import { useState, useCallback } from "react";

interface PrinterInfo {
  name: string;
}

interface ThermalPrinterState {
  connected: boolean;
  connecting: boolean;
  printerInfo: PrinterInfo | null;
  error: string | null;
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

function buildOrderReceiptHTML(order: OrderToPrint): string {
  const now = new Date().toLocaleString("pt-BR");

  const itemsHTML = order.items
    .map(
      (item) => `
      <tr>
        <td style="text-align:left;padding:2px 0;">${item.qty}x ${item.name}</td>
        <td style="text-align:right;padding:2px 0;">R$ ${(item.price * item.qty).toFixed(2)}</td>
      </tr>`
    )
    .join("");

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Pedido #${order.orderNumber}</title>
  <style>
    @page {
      margin: 0;
      size: 80mm auto;
    }
    body {
      font-family: 'Courier New', monospace;
      font-size: 12px;
      width: 72mm;
      margin: 4mm;
      padding: 0;
      color: #000;
    }
    .center { text-align: center; }
    .bold { font-weight: bold; }
    .big { font-size: 16px; font-weight: bold; }
    .separator { border-top: 1px dashed #000; margin: 6px 0; }
    table { width: 100%; border-collapse: collapse; }
    .total-row td { font-size: 14px; font-weight: bold; padding-top: 4px; }
  </style>
</head>
<body>
  <div class="center big">${order.storeName || "PEDIDO"}</div>
  <div class="separator"></div>
  <div class="center bold">PEDIDO #${order.orderNumber}</div>
  <div class="center">${now}</div>
  <div class="separator"></div>

  <div class="bold">Cliente: ${order.customerName}</div>
  ${order.customerPhone ? `<div>Tel: ${order.customerPhone}</div>` : ""}
  ${order.origin ? `<div>Origem: ${order.origin}</div>` : ""}
  ${order.paymentMethod ? `<div>Pagamento: ${order.paymentMethod}</div>` : ""}
  <div class="separator"></div>

  <div class="bold">ITENS:</div>
  <table>${itemsHTML}</table>
  <div class="separator"></div>

  <table>
    <tr>
      <td>Subtotal:</td>
      <td style="text-align:right">R$ ${order.subtotal.toFixed(2)}</td>
    </tr>
    ${order.deliveryFee > 0 ? `<tr><td>Entrega:</td><td style="text-align:right">R$ ${order.deliveryFee.toFixed(2)}</td></tr>` : ""}
    ${order.discount > 0 ? `<tr><td>Desconto:</td><td style="text-align:right">-R$ ${order.discount.toFixed(2)}</td></tr>` : ""}
    <tr class="total-row">
      <td>TOTAL:</td>
      <td style="text-align:right">R$ ${order.total.toFixed(2)}</td>
    </tr>
  </table>

  ${order.notes ? `<div class="separator"></div><div class="bold">OBS:</div><div>${order.notes}</div>` : ""}

  <div class="separator"></div>
  <div class="center">Obrigado pela preferencia!</div>
  <br><br>
</body>
</html>`;
}

function printHTML(html: string): Promise<boolean> {
  return new Promise((resolve) => {
    const printWindow = window.open("", "_blank", "width=350,height=600");
    if (!printWindow) {
      resolve(false);
      return;
    }

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();

    printWindow.onafterprint = () => {
      printWindow.close();
      resolve(true);
    };

    // Give the browser time to render before printing
    setTimeout(() => {
      printWindow.print();
      // Fallback close after 30s if onafterprint doesn't fire
      setTimeout(() => {
        try { printWindow.close(); } catch { /* already closed */ }
        resolve(true);
      }, 30000);
    }, 300);
  });
}

export function useThermalPrinter() {
  const [state, setState] = useState<ThermalPrinterState>({
    connected: true, // Always "connected" since we use OS drivers
    connecting: false,
    printerInfo: { name: "Driver do Sistema" },
    error: null,
  });

  const isSupported = true; // Always supported via window.print

  const connect = useCallback(async () => {
    setState({
      connected: true,
      connecting: false,
      printerInfo: { name: "Driver do Sistema" },
      error: null,
    });
  }, []);

  const disconnect = useCallback(async () => {
    setState({
      connected: true,
      connecting: false,
      printerInfo: { name: "Driver do Sistema" },
      error: null,
    });
  }, []);

  const printOrder = useCallback(async (order: OrderToPrint): Promise<boolean> => {
    try {
      const html = buildOrderReceiptHTML(order);
      const success = await printHTML(html);
      if (!success) {
        setState((prev) => ({ ...prev, error: "Não foi possível abrir a janela de impressão. Verifique se pop-ups estão permitidos." }));
      }
      return success;
    } catch (err: any) {
      setState((prev) => ({ ...prev, error: err.message || "Erro ao imprimir" }));
      return false;
    }
  }, []);

  const printTest = useCallback(async (): Promise<boolean> => {
    try {
      const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Teste de Impressão</title>
  <style>
    @page { margin: 0; size: 80mm auto; }
    body { font-family: 'Courier New', monospace; font-size: 12px; width: 72mm; margin: 4mm; text-align: center; }
    .big { font-size: 16px; font-weight: bold; }
    .separator { border-top: 1px dashed #000; margin: 6px 0; }
  </style>
</head>
<body>
  <div class="big">TESTE DE IMPRESSAO</div>
  <div class="separator"></div>
  <div>Impressora conectada!</div>
  <div>${new Date().toLocaleString("pt-BR")}</div>
  <div class="separator"></div>
  <br><br>
</body>
</html>`;
      const success = await printHTML(html);
      if (!success) {
        setState((prev) => ({ ...prev, error: "Pop-up bloqueado. Permita pop-ups para imprimir." }));
      }
      return success;
    } catch (err: any) {
      setState((prev) => ({ ...prev, error: err.message || "Erro ao imprimir teste" }));
      return false;
    }
  }, []);

  return {
    ...state,
    isSupported,
    connect,
    disconnect,
    printOrder,
    printTest,
  };
}
