import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentStore } from "./useCurrentStore";
import { toast } from "sonner";
import { buildOrderReceipt, buildTestReceipt, type ReceiptOrder, type ReceiptOptions } from "@/utils/escpos";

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

// Known thermal printer USB identifiers for auto-detection and friendly names
const KNOWN_PRINTERS: Array<{ vendorId: number; productId?: number; name: string; defaultBaud: number }> = [
  // Elgin i9 (USB)
  { vendorId: 0x0DD4, productId: 0x0205, name: "Elgin i9", defaultBaud: 115200 },
  { vendorId: 0x0DD4, productId: 0x0200, name: "Elgin i9", defaultBaud: 115200 },
  { vendorId: 0x0DD4, name: "Elgin", defaultBaud: 115200 },
  // Epson TM series
  { vendorId: 0x04B8, name: "Epson", defaultBaud: 9600 },
  // Bematech
  { vendorId: 0x0B1B, name: "Bematech", defaultBaud: 115200 },
  // Generic CH340 (common USB-Serial chip in thermal printers)
  { vendorId: 0x1A86, name: "Impressora USB", defaultBaud: 9600 },
];

// USB filters for the serial port picker — prioritizes known printers
const SERIAL_PORT_FILTERS = KNOWN_PRINTERS
  .filter((p) => p.productId)
  .map((p) => ({ usbVendorId: p.vendorId, usbProductId: p.productId! }));

function getKnownPrinterName(vendorId?: number, productId?: number): string | null {
  if (!vendorId) return null;
  // Try exact match first
  const exact = KNOWN_PRINTERS.find((p) => p.vendorId === vendorId && p.productId === productId);
  if (exact) return exact.name;
  // Try vendor-only match
  const vendor = KNOWN_PRINTERS.find((p) => p.vendorId === vendorId && !p.productId);
  if (vendor) return vendor.name;
  return null;
}

function getKnownPrinterBaud(vendorId?: number, productId?: number): number | null {
  if (!vendorId) return null;
  const exact = KNOWN_PRINTERS.find((p) => p.vendorId === vendorId && p.productId === productId);
  if (exact) return exact.defaultBaud;
  const vendor = KNOWN_PRINTERS.find((p) => p.vendorId === vendorId && !p.productId);
  if (vendor) return vendor.defaultBaud;
  return null;
}

function buildPrinterName(vendorId?: number, productId?: number): string {
  const known = getKnownPrinterName(vendorId, productId);
  if (known) return known;
  return `USB ${vendorId || "?"}:${productId || "?"}`;
}

export function useThermalPrinterInternal() {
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
    try {
      if (typeof navigator === "undefined" || !("serial" in navigator)) return false;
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
      // Show known printers first in the picker, but allow "all ports" as fallback
      let port: SerialPort;
      try {
        port = await navigator.serial.requestPort({ filters: SERIAL_PORT_FILTERS });
      } catch (filterErr: any) {
        if (filterErr.name === "NotFoundError") {
          // User cancelled or no matching device — try without filters
          port = await navigator.serial.requestPort();
        } else {
          throw filterErr;
        }
      }
      const info = port.getInfo();
      
      // Auto-detect best baud rate for known printers
      const knownBaud = getKnownPrinterBaud(info.usbVendorId, info.usbProductId);
      if (knownBaud && knownBaud !== baudRate) {
        setBaudRate(knownBaud);
      }
      
      const success = await openPort(port);

      if (success) {
        const printerName = buildPrinterName(info.usbVendorId, info.usbProductId);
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
        await savePrinterPreference(printerName, autoPrint, knownBaud ?? baudRate);
        toast.success("Impressora conectada com sucesso!");
      } else {
        setState((prev) => ({ ...prev, connecting: false }));
      }
    } catch (err: any) {
      if (err.name === "NotFoundError") {
        // User cancelled the picker
        setState((prev) => ({ ...prev, connecting: false, error: null }));
      } else if (err.name === "SecurityError" || err.name === "NotAllowedError") {
        setState((prev) => ({
          ...prev,
          connecting: false,
          error: "Acesso à porta serial bloqueado. Use Chrome/Edge fora de iframe.",
        }));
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

    let cancelled = false;

    const tryReconnect = async () => {
      try {
        const ports = await navigator.serial.getPorts();
        if (cancelled) return;
        console.log(`[Printer] Portas pareadas encontradas: ${ports.length}`);
        if (ports.length === 0) return;

        let targetPort = ports[0];
        for (const port of ports) {
          const info = port.getInfo();
          const portName = buildPrinterName(info.usbVendorId, info.usbProductId);
          if (portName === savedPrinterName) {
            targetPort = port;
            break;
          }
        }

        if (writerRef.current) {
          try { writerRef.current.releaseLock(); } catch {}
          writerRef.current = null;
        }

        let success = false;
        if (targetPort.readable || targetPort.writable) {
          if (targetPort.writable) {
            try {
              const writer = targetPort.writable.getWriter();
              portRef.current = targetPort;
              writerRef.current = writer;
              success = true;
            } catch (e) {
              try { await targetPort.close(); } catch {}
              await new Promise(r => setTimeout(r, 300));
            }
          }
        }

        if (!success) {
          try {
            await targetPort.open({ baudRate: savedBaudRate });
            if (targetPort.writable) {
              const writer = targetPort.writable.getWriter();
              portRef.current = targetPort;
              writerRef.current = writer;
              success = true;
            }
          } catch (err: any) {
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

        if (cancelled) return;

        if (success) {
          const info = targetPort.getInfo();
          const printerName = buildPrinterName(info.usbVendorId, info.usbProductId);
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
        console.warn("[Printer] Erro na reconexão:", err);
      }
    };

    const timer = setTimeout(tryReconnect, 500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      // Don't call closePort in cleanup - it causes crashes on re-render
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

  // Get receipt options from store
  const getReceiptOptions = useCallback((): ReceiptOptions => {
    return {
      cols: (store as any)?.printer_paper_width || 48,
      copies: (store as any)?.printer_copies || 1,
      footer: (store as any)?.printer_footer || "Obrigado pela preferencia!",
    };
  }, [store]);

  // Print order directly via ESC/POS
  const printOrder = useCallback(
    async (order: OrderToPrint): Promise<boolean> => {
      if (!state.connected || !writerRef.current) {
        toast.error("Impressora não conectada. Conecte a impressora térmica primeiro.");
        return false;
      }
      const data = buildOrderReceipt(order, getReceiptOptions());
      return writeToPort(data);
    },
    [state.connected, writeToPort, getReceiptOptions]
  );

  // Print test page
  const printTest = useCallback(async (): Promise<boolean> => {
    if (!state.connected || !writerRef.current) {
      setState((prev) => ({ ...prev, error: "Impressora não conectada" }));
      return false;
    }
    const data = buildTestReceipt(getReceiptOptions());
    return writeToPort(data);
  }, [state.connected, writeToPort, getReceiptOptions]);

  // ═══ Auto-print: listen for new orders via Realtime ═══
  const autoPrintRef = useRef(autoPrint);
  const connectedRef = useRef(state.connected);
  const printOrderRef = useRef(printOrder);
  const getReceiptOptionsRef = useRef(getReceiptOptions);

  useEffect(() => { autoPrintRef.current = autoPrint; }, [autoPrint]);
  useEffect(() => { connectedRef.current = state.connected; }, [state.connected]);
  useEffect(() => { printOrderRef.current = printOrder; }, [printOrder]);
  useEffect(() => { getReceiptOptionsRef.current = getReceiptOptions; }, [getReceiptOptions]);

  useEffect(() => {
    if (!store?.id) return;

    const channel = supabase
      .channel("auto-print-orders")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "store_orders",
          filter: `store_id=eq.${store.id}`,
        },
        async (payload) => {
          if (!autoPrintRef.current || !connectedRef.current) return;

          const row = payload.new as any;
          console.log(`[AutoPrint] Novo pedido #${row.order_number} detectado, imprimindo...`);

          // Parse items from JSON
          let items: any[] = [];
          try {
            items = typeof row.items === "string" ? JSON.parse(row.items) : (row.items || []);
          } catch { items = []; }

          const receiptOrder: ReceiptOrder = {
            orderNumber: row.order_number,
            customerName: row.customer_name || "Cliente",
            customerPhone: row.customer_phone || undefined,
            customerAddress: row.customer_address || undefined,
            items: items.map((it: any) => ({
              name: it.name || it.product_name || "Item",
              qty: it.qty || it.quantity || 1,
              price: it.price || 0,
              notes: it.notes || it.obs || undefined,
              extras: it.extras || it.addons || [],
            })),
            subtotal: row.subtotal || 0,
            deliveryFee: row.delivery_fee || 0,
            discount: row.discount || 0,
            total: row.total || 0,
            paymentMethod: row.payment_method || undefined,
            notes: row.notes || undefined,
            origin: row.origin || "loja",
            storeName: store.name,
            createdAt: row.created_at,
            isDelivery: row.origin !== "pdv" && !row.table_id,
          };

          const success = await printOrderRef.current(receiptOrder);
          if (success) {
            toast.success(`Pedido #${row.order_number} impresso automaticamente!`);
          } else {
            toast.error(`Falha ao imprimir pedido #${row.order_number} automaticamente`);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [store?.id]);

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
          name: buildPrinterName(info.usbVendorId, info.usbProductId),
          vendorId: info.usbVendorId,
          productId: info.usbProductId,
        };
      });
      setPairedPorts(infos);
    } catch (err) {
      console.warn("Erro ao listar portas pareadas:", err);
      setPairedPorts([]);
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

