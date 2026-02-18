import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentStore } from "./useCurrentStore";
import { toast } from "sonner";
import { buildOrderReceipt, buildTestReceipt, type ReceiptOrder } from "@/utils/escpos";

export type OrderToPrint = ReceiptOrder;

interface PrinterInfo {
  name: string;
  vendorId?: number;
  productId?: number;
}

interface ThermalPrinterState {
  connected: boolean;
  connecting: boolean;
  printerInfo: PrinterInfo | null;
  error: string | null;
}

const BAUD_RATES = [9600, 115200, 19200, 38400] as const;

export function useThermalPrinter() {
  const { store } = useCurrentStore();
  const portRef = useRef<SerialPort | null>(null);
  const writerRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null);

  const [state, setState] = useState<ThermalPrinterState>({
    connected: false,
    connecting: false,
    printerInfo: null,
    error: null,
  });

  const [autoPrint, setAutoPrint] = useState(false);

  const isSupported = typeof navigator !== "undefined" && "serial" in navigator;

  // Save printer preference to DB
  const savePrinterPreference = useCallback(
    async (printerName: string, autoP: boolean) => {
      if (!store) return;
      await supabase
        .from("stores")
        .update({ printer_name: printerName, auto_print: autoP } as any)
        .eq("id", store.id);
    },
    [store]
  );

  // Write raw bytes to the serial port
  const writeToPort = useCallback(async (data: Uint8Array): Promise<boolean> => {
    try {
      if (!writerRef.current) {
        throw new Error("Writer não disponível");
      }
      await writerRef.current.write(data);
      return true;
    } catch (err: any) {
      console.error("Erro ao escrever na porta serial:", err);
      setState((prev) => ({ ...prev, error: err.message || "Erro ao imprimir" }));
      return false;
    }
  }, []);

  // Open serial port and get writer
  const openPort = useCallback(async (port: SerialPort): Promise<boolean> => {
    // If the port is already open, just grab the writer
    try {
      if (port.writable) {
        const writer = port.writable.getWriter();
        portRef.current = port;
        writerRef.current = writer;
        return true;
      }
    } catch {}

    // Try multiple baud rates
    for (const baudRate of BAUD_RATES) {
      try {
        await port.open({ baudRate });
        if (!port.writable) {
          try { await port.close(); } catch {}
          continue;
        }
        const writer = port.writable.getWriter();
        portRef.current = port;
        writerRef.current = writer;
        console.log(`Impressora conectada com baudRate ${baudRate}`);
        return true;
      } catch (err: any) {
        // If port is already open, it throws InvalidStateError
        if (err.name === "InvalidStateError" && port.writable) {
          try {
            const writer = port.writable.getWriter();
            portRef.current = port;
            writerRef.current = writer;
            return true;
          } catch {}
        }
        // If it's not a baud rate issue, stop trying
        if (err.name !== "NetworkError") {
          console.error(`Erro ao abrir porta (baudRate ${baudRate}):`, err);
          setState((prev) => ({ ...prev, error: err.message }));
          return false;
        }
      }
    }
    setState((prev) => ({ ...prev, error: "Não foi possível abrir a porta serial com nenhum baud rate" }));
    return false;
  }, []);

  // Close port cleanly
  const closePort = useCallback(async () => {
    try {
      if (writerRef.current) {
        writerRef.current.releaseLock();
        writerRef.current = null;
      }
      if (portRef.current) {
        await portRef.current.close();
        portRef.current = null;
      }
    } catch (err) {
      console.warn("Erro ao fechar porta:", err);
    }
  }, []);

  // Connect — request a new port from user
  const connect = useCallback(async () => {
    if (!isSupported) {
      setState((prev) => ({ ...prev, error: "Web Serial API não suportada neste navegador. Use Chrome ou Edge." }));
      return;
    }

    setState((prev) => ({ ...prev, connecting: true, error: null }));

    try {
      const port = await navigator.serial.requestPort();
      const info = port.getInfo();
      const success = await openPort(port);

      if (success) {
        const printerName = `USB ${info.usbVendorId || ""}:${info.usbProductId || ""}`.trim();
        setState({
          connected: true,
          connecting: false,
          printerInfo: {
            name: printerName,
            vendorId: info.usbVendorId,
            productId: info.usbProductId,
          },
          error: null,
        });
        await savePrinterPreference(printerName, autoPrint);
        toast.success("Impressora conectada com sucesso!");
      } else {
        setState((prev) => ({ ...prev, connecting: false }));
      }
    } catch (err: any) {
      if (err.name === "NotFoundError") {
        // User cancelled the picker
        setState((prev) => ({ ...prev, connecting: false, error: null }));
      } else {
        setState((prev) => ({
          ...prev,
          connecting: false,
          error: err.message || "Erro ao conectar",
        }));
      }
    }
  }, [isSupported, openPort, savePrinterPreference, autoPrint]);

  // Disconnect
  const disconnect = useCallback(async () => {
    await closePort();
    setState({
      connected: false,
      connecting: false,
      printerInfo: null,
      error: null,
    });
    await savePrinterPreference("", false);
    setAutoPrint(false);
    toast.info("Impressora desconectada");
  }, [closePort, savePrinterPreference]);

  // Auto-reconnect to previously paired port on mount
  useEffect(() => {
    if (!isSupported || !store) return;

    const savedPrinterName = store.printer_name;
    const savedAutoPrint = store.auto_print || false;
    setAutoPrint(savedAutoPrint);

    if (!savedPrinterName || savedPrinterName === "" || savedPrinterName === "Driver do Sistema") return;

    // Try to reconnect to a previously authorized port
    const tryReconnect = async () => {
      try {
        const ports = await navigator.serial.getPorts();
        if (ports.length === 0) return;

        // Try to find matching port by vendor/product id from saved name
        let targetPort = ports[0]; // fallback to first available
        for (const port of ports) {
          const info = port.getInfo();
          const portName = `USB ${info.usbVendorId || ""}:${info.usbProductId || ""}`.trim();
          if (portName === savedPrinterName) {
            targetPort = port;
            break;
          }
        }

        const success = await openPort(targetPort);
        if (success) {
          const info = targetPort.getInfo();
          const printerName = `USB ${info.usbVendorId || ""}:${info.usbProductId || ""}`.trim();
          setState({
            connected: true,
            connecting: false,
            printerInfo: {
              name: printerName,
              vendorId: info.usbVendorId,
              productId: info.usbProductId,
            },
            error: null,
          });
          toast.success(`Impressora "${printerName}" reconectada automaticamente`);
        }
      } catch (err) {
        console.warn("Não foi possível reconectar à impressora:", err);
      }
    };

    tryReconnect();

    return () => {
      // Cleanup on unmount
      closePort();
    };
  }, [store?.id]);

  // Toggle auto print
  const toggleAutoPrint = useCallback(
    async (value: boolean) => {
      setAutoPrint(value);
      await savePrinterPreference(state.printerInfo?.name || "", value);
    },
    [savePrinterPreference, state.printerInfo]
  );

  // Print order directly via ESC/POS
  const printOrder = useCallback(
    async (order: OrderToPrint): Promise<boolean> => {
      if (!state.connected || !writerRef.current) {
        toast.error("Impressora não conectada. Conecte a impressora térmica primeiro.");
        return false;
      }
      const data = buildOrderReceipt(order);
      return writeToPort(data);
    },
    [state.connected, writeToPort]
  );

  // Print test page
  const printTest = useCallback(async (): Promise<boolean> => {
    if (!state.connected || !writerRef.current) {
      setState((prev) => ({ ...prev, error: "Impressora não conectada" }));
      return false;
    }
    const data = buildTestReceipt();
    return writeToPort(data);
  }, [state.connected, writeToPort]);

  return {
    ...state,
    isSupported,
    autoPrint,
    connect,
    disconnect,
    toggleAutoPrint,
    printOrder,
    printTest,
  };
}

// Fallback removed — printing only via Web Serial API (direct thermal printing)
