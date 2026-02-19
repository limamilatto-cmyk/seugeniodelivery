import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentStore } from "./useCurrentStore";
import { toast } from "sonner";
import { buildOrderReceipt, buildTestReceipt, type ReceiptOrder } from "@/utils/escpos";

export type OrderToPrint = ReceiptOrder;

export interface PrinterInfo {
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
type BaudRate = typeof BAUD_RATES[number];

export { BAUD_RATES };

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
  const [baudRate, setBaudRate] = useState<number>(9600);
  const [pairedPorts, setPairedPorts] = useState<PrinterInfo[]>([]);

  // Check if Serial API is available AND allowed by permissions policy
  const isSupported = (() => {
    if (typeof navigator === "undefined" || !("serial" in navigator)) return false;
    try {
      // Test if permissions policy allows serial access (blocked in iframes)
      const isIframe = window.self !== window.top;
      if (isIframe) return false;
      return true;
    } catch {
      return false;
    }
  })();

  // Save printer preference to DB
  const savePrinterPreference = useCallback(
    async (printerName: string, autoP: boolean, baud?: number) => {
      if (!store) return;
      await supabase
        .from("stores")
        .update({ printer_name: printerName, auto_print: autoP, printer_baud_rate: baud ?? baudRate } as any)
        .eq("id", store.id);
    },
    [store, baudRate]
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
    // Release any existing writer first
    if (writerRef.current) {
      try { writerRef.current.releaseLock(); } catch {}
      writerRef.current = null;
    }

    // If the port is already open (has writable stream), just grab the writer
    if (port.readable || port.writable) {
      try {
        if (port.writable) {
          const writer = port.writable.getWriter();
          portRef.current = port;
          writerRef.current = writer;
          console.log("Impressora: reutilizando porta já aberta");
          return true;
        }
      } catch (e) {
        // Port is open but writable is locked/broken — close and reopen
        console.warn("Porta aberta mas sem writer, fechando para reabrir...", e);
        try { await port.close(); } catch {}
        // Small delay after close
        await new Promise(r => setTimeout(r, 200));
      }
    }

    // Try to open with the user-selected baud rate first
    const orderedRates = [baudRate, ...BAUD_RATES.filter(r => r !== baudRate)];
    for (const rate of orderedRates) {
      try {
        await port.open({ baudRate: rate });
        if (!port.writable) {
          try { await port.close(); } catch {}
          continue;
        }
        const writer = port.writable.getWriter();
        portRef.current = port;
        writerRef.current = writer;
        console.log(`Impressora conectada com baudRate ${rate}`);
        return true;
      } catch (err: any) {
        if (err.name === "InvalidStateError") {
          // Port is already open — try to grab the writer directly
          if (port.writable) {
            try {
              const writer = port.writable.getWriter();
              portRef.current = port;
              writerRef.current = writer;
              console.log("Impressora: InvalidStateError mas conseguiu writer");
              return true;
            } catch {}
          }
          // Try closing and reopening
          try { await port.close(); } catch {}
          await new Promise(r => setTimeout(r, 200));
          try {
            await port.open({ baudRate: rate });
            if (port.writable) {
              const writer = port.writable.getWriter();
              portRef.current = port;
              writerRef.current = writer;
              console.log(`Impressora reconectada após close/reopen com baudRate ${rate}`);
              return true;
            }
          } catch (retryErr) {
            console.warn("Retry open falhou:", retryErr);
          }
        }
        if (err.name !== "NetworkError" && err.name !== "InvalidStateError") {
          console.error(`Erro ao abrir porta (baudRate ${rate}):`, err);
          setState((prev) => ({ ...prev, error: err.message }));
          return false;
        }
      }
    }
    setState((prev) => ({ ...prev, error: "Não foi possível abrir a porta serial. Tente desconectar e reconectar o cabo USB." }));
    return false;
  }, [baudRate]);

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
    const savedBaudRate = (store as any).printer_baud_rate || 9600;
    setAutoPrint(savedAutoPrint);
    setBaudRate(savedBaudRate);

    if (!savedPrinterName || savedPrinterName === "" || savedPrinterName === "Driver do Sistema") {
      console.log("[Printer] Nenhuma impressora salva para reconectar");
      return;
    }

    // Try to reconnect to a previously authorized port
    const tryReconnect = async () => {
      try {
        const ports = await navigator.serial.getPorts();
        console.log(`[Printer] Portas pareadas encontradas: ${ports.length}`);
        if (ports.length === 0) {
          console.log("[Printer] Nenhuma porta pareada disponível");
          return;
        }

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

        // Release existing writer before reconnecting
        if (writerRef.current) {
          try { writerRef.current.releaseLock(); } catch {}
          writerRef.current = null;
        }

        // Try to open - if already open, reuse
        let success = false;
        if (targetPort.readable || targetPort.writable) {
          console.log("[Printer] Porta já aberta, reutilizando...");
          if (targetPort.writable) {
            try {
              const writer = targetPort.writable.getWriter();
              portRef.current = targetPort;
              writerRef.current = writer;
              success = true;
            } catch (e) {
              console.warn("[Printer] Writer lock falhou, fechando porta...", e);
              try { await targetPort.close(); } catch {}
              await new Promise(r => setTimeout(r, 300));
            }
          }
        }

        if (!success) {
          // Open with saved baud rate
          try {
            console.log(`[Printer] Abrindo porta com baudRate ${savedBaudRate}...`);
            await targetPort.open({ baudRate: savedBaudRate });
            if (targetPort.writable) {
              const writer = targetPort.writable.getWriter();
              portRef.current = targetPort;
              writerRef.current = writer;
              success = true;
            }
          } catch (err: any) {
            console.error("[Printer] Erro ao abrir porta na reconexão:", err);
            // If InvalidStateError, port might be open already
            if (err.name === "InvalidStateError" && targetPort.writable) {
              try {
                const writer = targetPort.writable.getWriter();
                portRef.current = targetPort;
                writerRef.current = writer;
                success = true;
              } catch {}
            }
          }
        }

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
          console.log(`[Printer] ✅ Reconectada: ${printerName}`);
          toast.success(`Impressora "${printerName}" reconectada automaticamente`);
        } else {
          console.warn("[Printer] ❌ Não foi possível reconectar");
        }
      } catch (err) {
        console.warn("[Printer] Erro na reconexão:", err);
      }
    };

    // Small delay to ensure page is fully loaded
    const timer = setTimeout(tryReconnect, 500);

    return () => {
      clearTimeout(timer);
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

  // Change baud rate
  const changeBaudRate = useCallback(
    async (newRate: number) => {
      setBaudRate(newRate);
      if (store) {
        await supabase
          .from("stores")
          .update({ printer_baud_rate: newRate } as any)
          .eq("id", store.id);
      }
      toast.info(`Baud rate alterado para ${newRate}. Reconecte a impressora.`);
      await closePort();
      setState({
        connected: false,
        connecting: false,
        printerInfo: null,
        error: null,
      });
    },
    [store, closePort]
  );

  // List all previously paired serial ports
  const refreshPairedPorts = useCallback(async () => {
    if (!isSupported) return;
    try {
      const ports = await navigator.serial.getPorts();
      const infos: PrinterInfo[] = ports.map((port) => {
        const info = port.getInfo();
        return {
          name: `USB ${info.usbVendorId || "?"}:${info.usbProductId || "?"}`.trim(),
          vendorId: info.usbVendorId,
          productId: info.usbProductId,
        };
      });
      setPairedPorts(infos);
    } catch (err) {
      console.warn("Erro ao listar portas pareadas:", err);
    }
  }, [isSupported]);

  // Refresh paired ports on mount and when store changes
  useEffect(() => {
    refreshPairedPorts();
  }, [refreshPairedPorts]);

  // Connect to a specific paired port by index or info
  const connectToPairedPort = useCallback(
    async (portInfo: PrinterInfo) => {
      if (!isSupported) return;
      setState((prev) => ({ ...prev, connecting: true, error: null }));
      try {
        const ports = await navigator.serial.getPorts();
        const target = ports.find((p) => {
          const info = p.getInfo();
          return info.usbVendorId === portInfo.vendorId && info.usbProductId === portInfo.productId;
        });
        if (!target) {
          setState((prev) => ({ ...prev, connecting: false, error: "Porta não encontrada. Pareie novamente." }));
          return;
        }
        const success = await openPort(target);
        if (success) {
          setState({
            connected: true,
            connecting: false,
            printerInfo: portInfo,
            error: null,
          });
          await savePrinterPreference(portInfo.name, autoPrint);
          toast.success(`Impressora "${portInfo.name}" conectada!`);
        } else {
          setState((prev) => ({ ...prev, connecting: false }));
        }
      } catch (err: any) {
        setState((prev) => ({ ...prev, connecting: false, error: err.message }));
      }
    },
    [isSupported, openPort, savePrinterPreference, autoPrint]
  );

  return {
    ...state,
    isSupported,
    autoPrint,
    baudRate,
    pairedPorts,
    connect,
    connectToPairedPort,
    disconnect,
    toggleAutoPrint,
    changeBaudRate,
    refreshPairedPorts,
    printOrder,
    printTest,
  };
}

