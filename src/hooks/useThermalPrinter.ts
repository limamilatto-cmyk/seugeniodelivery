import { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentStore } from "./useCurrentStore";
import { toast } from "sonner";
import { buildOrderReceipt, buildTestReceipt, type ReceiptOrder } from "@/utils/escpos";
import { printReceiptHTML } from "@/utils/printSystem";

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
  printers: any[];
  error: string | null;
}

const BAUD_RATES = [9600, 115200, 19200, 38400] as const;
type BaudRate = typeof BAUD_RATES[number];

export { BAUD_RATES };

declare global {
  interface Window {
    electronAPI?: {
      platform: string;
      getPrinters: () => Promise<any[]>;
      printReceipt: (payload: any) => Promise<{ success: boolean; error?: string }>;
      printTest: (payload: any) => Promise<{ success: boolean; error?: string }>;
      printHTML: (payload: any) => Promise<{ success: boolean; error?: string }>;
    };
  }
}

export function useThermalPrinter() {
  const { store } = useCurrentStore();
  const portRef = useRef<SerialPort | null>(null);
  const writerRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null);

  const isElectron = useMemo(() => !!window.electronAPI, []);

  const [state, setState] = useState<ThermalPrinterState>({
    connected: false,
    connecting: false,
    printerInfo: null,
    printers: [],
    error: null,
  });

  const [electronPrinters, setElectronPrinters] = useState<any[]>([]);

  const [autoPrint, setAutoPrint] = useState(false);
  const [baudRate, setBaudRate] = useState<number>(9600);
  const [paperWidth, setPaperWidth] = useState<string>("80");

  const isSupported = typeof navigator !== "undefined" && "serial" in navigator;

  // Save printer preference to DB
  const savePrinterPreference = useCallback(
    async (printerName: string, autoP: boolean, baud?: number, width?: string) => {
      if (!store) return;
      
      // Save to localStorage for immediate reload
      localStorage.setItem(`printer_pref_${store.id}`, JSON.stringify({
        name: printerName,
        auto: autoP,
        baud: baud ?? baudRate,
        width: width ?? paperWidth
      }));

      await supabase
        .from("stores")
        .update({ 
          printer_name: printerName, 
          auto_print: autoP, 
          printer_baud_rate: baud ?? baudRate,
          printer_paper_width: parseInt(width ?? paperWidth)
        } as any)
        .eq("id", store.id);
    },
    [store, baudRate, paperWidth]
  );

  const fetchStorePrinters = useCallback(async () => {
    if (!store) return;
    const { data } = await supabase
      .from("store_printers")
      .select("*")
      .eq("store_id", store.id)
      .eq("is_active", true);
    
    if (data) {
      setState(prev => ({ ...prev, printers: data }));
    }
  }, [store]);

  useEffect(() => {
    fetchStorePrinters();
  }, [fetchStorePrinters]);

  const refreshPrinters = useCallback(async () => {
    if (isElectron && window.electronAPI) {
      try {
        const printers = await window.electronAPI.getPrinters();
        setElectronPrinters(printers);
        return printers;
      } catch (err) {
        console.error("Erro ao listar impressoras Electron:", err);
      }
    }
    return [];
  }, [isElectron]);

  const connectElectronPrinter = useCallback(async (printerName: string) => {
    setState((prev) => ({ ...prev, connecting: true }));
    try {
      // When connecting a main printer in Electron, we also sync the basic store preference
      await savePrinterPreference(printerName, autoPrint, baudRate, paperWidth);
      setState(prev => ({
        ...prev,
        connected: true,
        connecting: false,
        printerInfo: { name: printerName },
        error: null,
      }));
      toast.success(`Impressora "${printerName}" conectada!`);
    } catch (err: any) {
      setState((prev) => ({ ...prev, connecting: false, error: err.message }));
    }
  }, [savePrinterPreference, autoPrint]);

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
    try {
      if (port.writable) {
        const writer = port.writable.getWriter();
        portRef.current = port;
        writerRef.current = writer;
        return true;
      }
    } catch {}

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
        return true;
      } catch (err: any) {
        if (err.name === "InvalidStateError" && port.writable) {
          try {
            const writer = port.writable.getWriter();
            portRef.current = port;
            writerRef.current = writer;
            return true;
          } catch {}
        }
        if (err.name !== "NetworkError") {
          setState((prev) => ({ ...prev, error: err.message }));
          return false;
        }
      }
    }
    setState((prev) => ({ ...prev, error: "Não foi possível abrir a porta serial" }));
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

  const connectSystemDriver = useCallback(async () => {
    await savePrinterPreference("Driver do Sistema", autoPrint);
    setState(prev => ({
      ...prev,
      connected: true,
      connecting: false,
      printerInfo: { name: "Driver do Sistema" },
      error: null,
    }));
    toast.success("Driver do sistema ativado");
  }, [savePrinterPreference, autoPrint]);

  const connect = useCallback(async () => {
    if (!isSupported) {
      toast.info("Web Serial não suportado. Ativando driver do sistema.");
      await connectSystemDriver();
      return;
    }

    if (window.self !== window.top) {
      toast.info("Acesso USB bloqueado no editor. Ativando driver do sistema.");
      await connectSystemDriver();
      return;
    }

    setState((prev) => ({ ...prev, connecting: true, error: null }));

    try {
      const port = await navigator.serial.requestPort();
      const info = port.getInfo();
      const success = await openPort(port);

      if (success) {
        const printerName = `USB ${info.usbVendorId || ""}:${info.usbProductId || ""}`.trim();
        setState(prev => ({
          ...prev,
          connected: true,
          connecting: false,
          printerInfo: {
            name: printerName,
            vendorId: info.usbVendorId,
            productId: info.usbProductId,
          },
          error: null,
        }));
        await savePrinterPreference(printerName, autoPrint, baudRate, paperWidth);
        toast.success("Impressora conectada com sucesso!");
      } else {
        setState((prev) => ({ ...prev, connecting: false }));
      }
    } catch (err: any) {
      if (err.name === "NotFoundError") {
        setState((prev) => ({ ...prev, connecting: false, error: null }));
      } else {
        setState((prev) => ({
          ...prev,
          connecting: false,
          error: err.message || "Erro ao conectar",
        }));
      }
    }
  }, [isSupported, openPort, savePrinterPreference, autoPrint, connectSystemDriver]);

  const disconnect = useCallback(async () => {
    await closePort();
    setState(prev => ({
      ...prev,
      connected: false,
      connecting: false,
      printerInfo: null,
      error: null,
    }));
    await savePrinterPreference("", false);
    setAutoPrint(false);
    toast.info("Impressora desconectada");
  }, [closePort, savePrinterPreference]);

  useEffect(() => {
    if (!store) return;

    const savedPrinterName = store.printer_name;
    const savedAutoPrint = store.auto_print || false;
    const savedBaudRate = (store as any).printer_baud_rate || 9600;
    const savedWidth = String(store.printer_paper_width || "80");

    setAutoPrint(savedAutoPrint);
    setBaudRate(savedBaudRate);
    setPaperWidth(savedWidth);

    // LocalStorage fallback for faster load if store is still loading or for redundancy
    const localPref = localStorage.getItem(`printer_pref_${store.id}`);
    if (localPref) {
      const parsed = JSON.parse(localPref);
      // We could use this to speed up initial state before store hook completes
    }

    if (!savedPrinterName || savedPrinterName === "") return;

    if (savedPrinterName === "Driver do Sistema" || (isElectron && savedPrinterName)) {
      setState(prev => ({
        ...prev,
        connected: true,
        connecting: false,
        printerInfo: { name: savedPrinterName },
        error: null,
      }));
      if (isElectron) refreshPrinters();
      return;
    }

    if (!isSupported) return;

    const tryReconnect = async () => {
      try {
        const ports = await navigator.serial.getPorts();
        if (ports.length === 0) return;

        let targetPort = ports[0];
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
        setState(prev => ({
          ...prev,
          connected: true,
          connecting: false,
          printerInfo: {
            name: printerName,
            vendorId: info.usbVendorId,
            productId: info.usbProductId,
          },
          error: null,
        }));
        }
      } catch (err) {
        console.warn("Não foi possível reconectar:", err);
      }
    };

    tryReconnect();

    return () => {
      closePort();
    };
  }, [store?.id, isSupported, openPort, closePort]);

  const toggleAutoPrint = useCallback(
    async (value: boolean) => {
      setAutoPrint(value);
      await savePrinterPreference(state.printerInfo?.name || store?.printer_name || "", value);
    },
    [savePrinterPreference, state.printerInfo, store?.printer_name]
  );

  const changePaperWidth = useCallback(
    async (width: string) => {
      setPaperWidth(width);
      await savePrinterPreference(state.printerInfo?.name || store?.printer_name || "", autoPrint, baudRate, width);
    },
    [savePrinterPreference, state.printerInfo, store?.printer_name, autoPrint, baudRate]
  );

  const addHistory = useCallback((title: string, success: boolean) => {
    const history = JSON.parse(localStorage.getItem('print_history') || '[]');
    const newEntry = { title, success, timestamp: new Date().toISOString() };
    localStorage.setItem('print_history', JSON.stringify([newEntry, ...history].slice(0, 10)));
  }, []);

  const printOrder = useCallback(
    async (order: OrderToPrint): Promise<boolean> => {
      if (!state.connected) {
        toast.error("Impressora não conectada.");
        return false;
      }

      if (isElectron && window.electronAPI) {
        const printersToUse = state.printers.length > 0 
          ? state.printers 
          : (state.connected ? [{ device_name: state.printerInfo?.name, role: 'all', paper_width: (store as any)?.printer_paper_width || '80', type: 'pos' }] : []);

        if (printersToUse.length === 0) {
          toast.error("Nenhuma impressora configurada.");
          return false;
        }

        let allSuccess = true;

        for (const prnt of printersToUse) {
          // Filtrar itens por papel da impressora
          const filteredItems = order.items.filter(item => {
            if (prnt.role === 'all') return true;
            const itemRole = (item as any).print_role || 'kitchen';
            return itemRole === prnt.role;
          });

          if (filteredItems.length === 0) continue;

          const data = [
            {
              type: 'text',
              value: `${order.storeName || "PEDIDO"} - ${prnt.role.toUpperCase()}`,
              style: { fontWeight: '700', textAlign: 'center', fontSize: '18px' }
            },
            {
              type: 'text',
              value: `PEDIDO #${order.orderNumber}`,
              style: { fontWeight: '700', textAlign: 'center', fontSize: '16px' }
            },
            {
              type: 'text',
              value: new Date().toLocaleString('pt-BR'),
              style: { textAlign: 'center', fontSize: '12px', marginBottom: '10px' }
            },
            {
              type: 'text',
              value: `Cliente: ${order.customerName}`,
              style: { fontSize: '12px', fontWeight: 'bold' }
            },
            {
              type: 'text',
              value: '--------------------------------',
              style: { textAlign: 'center' }
            },
            ...filteredItems.map(item => ({
              type: 'text',
              value: `${item.qty}x ${item.name}`,
              style: { fontSize: '14px', fontWeight: 'bold' }
            })),
            {
              type: 'text',
              value: '--------------------------------',
              style: { textAlign: 'center' }
            },
            {
              type: 'text',
              value: `\n${order.notes ? `OBS: ${order.notes}\n` : ''}`,
              style: { fontSize: '12px' }
            }
          ];

          const res = await window.electronAPI.printReceipt({
            printerName: prnt.device_name,
            data,
            options: { width: `${prnt.paper_width}mm`, copies: (store as any)?.printer_copies || 1 }
          });

          if (!res.success) {
            toast.error(`Erro na impressora ${prnt.name}: ${res.error}`);
            allSuccess = false;
          }
          addHistory(`Pedido #${order.orderNumber} (${prnt.role})`, res.success);
        }
        return allSuccess;
      }

      if (state.printerInfo?.name === "Driver do Sistema") {
        printReceiptHTML(order);
        return true;
      }

      if (!writerRef.current) {
        toast.error("Cabo USB da impressora desconectado.");
        return false;
      }

      const data = buildOrderReceipt(order);
      return writeToPort(data);
    },
    [state.connected, state.printerInfo, writeToPort]
  );

  const printTest = useCallback(async (): Promise<boolean> => {
    if (!state.connected) {
      setState((prev) => ({ ...prev, error: "Impressora não conectada" }));
      return false;
    }

    if (isElectron && window.electronAPI && state.printerInfo?.name !== "Driver do Sistema") {
      const paperWidth = (store as any)?.printer_paper_width || 80;
      const res = await window.electronAPI.printTest({
        printerName: state.printerInfo?.name,
        width: `${paperWidth}mm`
      });
      addHistory('Impressão de Teste', res.success);
      return res.success;
    }

    if (state.printerInfo?.name === "Driver do Sistema") {
      toast.info("Teste não disponível para driver do sistema");
      return true;
    }

    if (!writerRef.current) {
      setState((prev) => ({ ...prev, error: "Cabo USB desconectado" }));
      return false;
    }

    const data = buildTestReceipt();
    return writeToPort(data);
  }, [state.connected, state.printerInfo, writeToPort]);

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
      setState(prev => ({
        ...prev,
        connected: false,
        connecting: false,
        printerInfo: null,
        error: null,
      }));
    },
    [store, closePort]
  );

  return {
    ...state,
    isSupported,
    isElectron,
    electronPrinters,
    autoPrint,
    baudRate,
    connect,
    connectSystemDriver,
    connectElectronPrinter,
    refreshPrinters,
    disconnect,
    toggleAutoPrint,
    changeBaudRate,
    printOrder,
    printTest,
  };
}
