/// <reference path="../types/web-serial.d.ts" />
import { useState, useCallback, useRef } from "react";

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

// ESC/POS Commands
const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

const CMD = {
  INIT: new Uint8Array([ESC, 0x40]),
  BOLD_ON: new Uint8Array([ESC, 0x45, 0x01]),
  BOLD_OFF: new Uint8Array([ESC, 0x45, 0x00]),
  CENTER: new Uint8Array([ESC, 0x61, 0x01]),
  LEFT: new Uint8Array([ESC, 0x61, 0x00]),
  RIGHT: new Uint8Array([ESC, 0x61, 0x02]),
  DOUBLE_HEIGHT: new Uint8Array([ESC, 0x21, 0x10]),
  NORMAL_SIZE: new Uint8Array([ESC, 0x21, 0x00]),
  CUT: new Uint8Array([GS, 0x56, 0x00]),
  PARTIAL_CUT: new Uint8Array([GS, 0x56, 0x01]),
  FEED: new Uint8Array([ESC, 0x64, 0x04]),
  LINE: new Uint8Array([LF]),
};

function textToBytes(text: string): Uint8Array {
  const encoder = new TextEncoder();
  return encoder.encode(text);
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const totalLength = arrays.reduce((sum, arr) => sum + arr.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const arr of arrays) {
    result.set(arr, offset);
    offset += arr.length;
  }
  return result;
}

export interface OrderToPrint {
  orderNumber: number;
  customerName: string;
  customerPhone?: string;
  items: Array<{ name: string; qty: number; price: number }>;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod?: string;
  notes?: string;
  origin?: string;
  storeName?: string;
}

function buildOrderReceipt(order: OrderToPrint): Uint8Array {
  const separator = "--------------------------------";
  const now = new Date().toLocaleString("pt-BR");

  const parts: Uint8Array[] = [
    CMD.INIT,
    // Header
    CMD.CENTER,
    CMD.BOLD_ON,
    CMD.DOUBLE_HEIGHT,
    textToBytes(order.storeName || "PEDIDO"),
    CMD.LINE,
    CMD.NORMAL_SIZE,
    CMD.BOLD_OFF,
    textToBytes(separator),
    CMD.LINE,
    CMD.BOLD_ON,
    textToBytes(`PEDIDO #${order.orderNumber}`),
    CMD.LINE,
    CMD.BOLD_OFF,
    textToBytes(now),
    CMD.LINE,
    textToBytes(separator),
    CMD.LINE,

    // Customer
    CMD.LEFT,
    CMD.BOLD_ON,
    textToBytes(`Cliente: ${order.customerName}`),
    CMD.LINE,
    CMD.BOLD_OFF,
  ];

  if (order.customerPhone) {
    parts.push(textToBytes(`Tel: ${order.customerPhone}`), CMD.LINE);
  }
  if (order.origin) {
    parts.push(textToBytes(`Origem: ${order.origin}`), CMD.LINE);
  }
  if (order.paymentMethod) {
    parts.push(textToBytes(`Pagamento: ${order.paymentMethod}`), CMD.LINE);
  }

  parts.push(textToBytes(separator), CMD.LINE);

  // Items
  parts.push(CMD.BOLD_ON, textToBytes("ITENS:"), CMD.LINE, CMD.BOLD_OFF);

  for (const item of order.items) {
    const itemTotal = (item.price * item.qty).toFixed(2);
    parts.push(
      textToBytes(`${item.qty}x ${item.name}`),
      CMD.LINE,
      CMD.RIGHT,
      textToBytes(`R$ ${itemTotal}`),
      CMD.LINE,
      CMD.LEFT
    );
  }

  parts.push(textToBytes(separator), CMD.LINE);

  // Totals
  parts.push(
    textToBytes(`Subtotal:      R$ ${order.subtotal.toFixed(2)}`),
    CMD.LINE
  );
  if (order.deliveryFee > 0) {
    parts.push(
      textToBytes(`Entrega:       R$ ${order.deliveryFee.toFixed(2)}`),
      CMD.LINE
    );
  }
  if (order.discount > 0) {
    parts.push(
      textToBytes(`Desconto:     -R$ ${order.discount.toFixed(2)}`),
      CMD.LINE
    );
  }

  parts.push(
    CMD.BOLD_ON,
    CMD.DOUBLE_HEIGHT,
    textToBytes(`TOTAL: R$ ${order.total.toFixed(2)}`),
    CMD.LINE,
    CMD.NORMAL_SIZE,
    CMD.BOLD_OFF
  );

  // Notes
  if (order.notes) {
    parts.push(
      textToBytes(separator),
      CMD.LINE,
      CMD.BOLD_ON,
      textToBytes("OBS: "),
      CMD.BOLD_OFF,
      textToBytes(order.notes),
      CMD.LINE
    );
  }

  // Footer
  parts.push(
    textToBytes(separator),
    CMD.LINE,
    CMD.CENTER,
    textToBytes("Obrigado pela preferencia!"),
    CMD.LINE,
    CMD.FEED,
    CMD.PARTIAL_CUT
  );

  return concatBytes(...parts);
}

export function useThermalPrinter() {
  const [state, setState] = useState<ThermalPrinterState>({
    connected: false,
    connecting: false,
    printerInfo: null,
    error: null,
  });

  const portRef = useRef<SerialPort | null>(null);
  const writerRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null);

  const isSupported = typeof navigator !== "undefined" && "serial" in navigator;

  const connect = useCallback(async () => {
    if (!isSupported) {
      setState((prev) => ({ ...prev, error: "Web Serial API não suportada neste navegador. Use Chrome ou Edge." }));
      return;
    }

    setState((prev) => ({ ...prev, connecting: true, error: null }));

    try {
      const port = await navigator.serial.requestPort();
      await port.open({ baudRate: 9600 });

      const info = port.getInfo();
      portRef.current = port;

      if (port.writable) {
        writerRef.current = port.writable.getWriter();
      }

      setState({
        connected: true,
        connecting: false,
        printerInfo: {
          name: `Impressora ${info.usbVendorId ? `(${info.usbVendorId.toString(16).toUpperCase()})` : "Serial"}`,
          vendorId: info.usbVendorId,
          productId: info.usbProductId,
        },
        error: null,
      });
    } catch (err: any) {
      if (err.name === "NotFoundError") {
        // User cancelled the dialog
        setState((prev) => ({ ...prev, connecting: false }));
        return;
      }
      setState({
        connected: false,
        connecting: false,
        printerInfo: null,
        error: err.message || "Erro ao conectar impressora",
      });
    }
  }, [isSupported]);

  const disconnect = useCallback(async () => {
    try {
      if (writerRef.current) {
        writerRef.current.releaseLock();
        writerRef.current = null;
      }
      if (portRef.current) {
        await portRef.current.close();
        portRef.current = null;
      }
    } catch {
      // Ignore close errors
    }
    setState({
      connected: false,
      connecting: false,
      printerInfo: null,
      error: null,
    });
  }, []);

  const printOrder = useCallback(async (order: OrderToPrint): Promise<boolean> => {
    if (!writerRef.current || !state.connected) {
      setState((prev) => ({ ...prev, error: "Impressora não conectada" }));
      return false;
    }

    try {
      const data = buildOrderReceipt(order);
      await writerRef.current.write(data);
      return true;
    } catch (err: any) {
      setState((prev) => ({ ...prev, error: err.message || "Erro ao imprimir" }));
      // Try to reconnect
      await disconnect();
      return false;
    }
  }, [state.connected, disconnect]);

  const printTest = useCallback(async (): Promise<boolean> => {
    if (!writerRef.current || !state.connected) {
      setState((prev) => ({ ...prev, error: "Impressora não conectada" }));
      return false;
    }

    try {
      const data = concatBytes(
        CMD.INIT,
        CMD.CENTER,
        CMD.BOLD_ON,
        CMD.DOUBLE_HEIGHT,
        textToBytes("TESTE DE IMPRESSAO"),
        CMD.LINE,
        CMD.NORMAL_SIZE,
        CMD.BOLD_OFF,
        textToBytes("--------------------------------"),
        CMD.LINE,
        textToBytes("Impressora conectada!"),
        CMD.LINE,
        textToBytes(new Date().toLocaleString("pt-BR")),
        CMD.LINE,
        textToBytes("--------------------------------"),
        CMD.LINE,
        CMD.FEED,
        CMD.PARTIAL_CUT
      );
      await writerRef.current.write(data);
      return true;
    } catch (err: any) {
      setState((prev) => ({ ...prev, error: err.message || "Erro ao imprimir teste" }));
      await disconnect();
      return false;
    }
  }, [state.connected, disconnect]);

  return {
    ...state,
    isSupported,
    connect,
    disconnect,
    printOrder,
    printTest,
  };
}