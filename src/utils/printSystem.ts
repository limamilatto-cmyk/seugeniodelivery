 import { ReceiptOrder } from "./escpos";
 
function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function buildReceiptHTML(order: ReceiptOrder, paperWidth: number = 80): string {
  const now = new Date().toLocaleString("pt-BR");
  const widthMm = paperWidth === 58 ? 58 : 80;
  const fontSize = widthMm === 58 ? 11 : 12;
  const address: any = (order as any).address;
  const addressLine =
    typeof address === "string"
      ? address
      : address
      ? [address.street, address.number, address.complement, address.neighborhood, address.city]
          .filter(Boolean)
          .join(", ")
      : "";
  const changeFor = (order as any).changeFor;
  const orderType = (order as any).orderType || (order as any).origin;
  const tableNumber = (order as any).tableNumber;

  const itemsHtml = order.items
    .map((item: any) => {
      const lines = String(item.name || "").split("\n");
      const title = esc(lines[0]);
      const extras = lines
        .slice(1)
        .map((l: string) => l.trim())
        .filter(Boolean);
      const addons: any[] = item.addons || item.extras || [];
      const notes: string = item.notes || item.observation || "";
      return `
        <div class="flex bold">
          <span>${item.qty}x ${title}</span>
          <span>R$ ${(Number(item.price) * Number(item.qty)).toFixed(2)}</span>
        </div>
        ${extras.map((l) => `<div class="sub">• ${esc(l)}</div>`).join("")}
        ${addons
          .map(
            (a: any) =>
              `<div class="sub">+ ${esc(a.name || a)}${
                a.price ? ` (R$ ${Number(a.price).toFixed(2)})` : ""
              }</div>`
          )
          .join("")}
        ${notes ? `<div class="sub italic">Obs: ${esc(notes)}</div>` : ""}
      `;
    })
    .join("");

  return `
    <html><head><meta charset="utf-8"/><style>
      @page { margin: 0; size: ${widthMm}mm auto; }
      body { font-family: 'Courier New', monospace; width: ${widthMm}mm; margin: 0; padding: 3mm; font-size: ${fontSize}px; line-height: 1.3; }
      .center { text-align: center; }
      .bold { font-weight: bold; }
      .large { font-size: ${fontSize + 3}px; }
      .dashed { border-top: 1px dashed #000; margin: 4px 0; }
      .flex { display: flex; justify-content: space-between; gap: 6px; }
      .sub { padding-left: 10px; font-size: ${fontSize - 1}px; }
      .italic { font-style: italic; }
    </style></head><body>
      <div class="center bold large">${esc(order.storeName || "PEDIDO")}</div>
      <div class="center">${now}</div>
      <div class="dashed"></div>
      <div class="center bold large">PEDIDO #${esc(order.orderNumber)}</div>
      ${orderType ? `<div class="center">${esc(orderType)}</div>` : ""}
      ${tableNumber ? `<div class="center bold">MESA ${esc(tableNumber)}</div>` : ""}
      <div class="dashed"></div>
      <div class="bold">Cliente: ${esc(order.customerName)}</div>
      ${order.customerPhone ? `<div>Tel: ${esc(order.customerPhone)}</div>` : ""}
      ${addressLine ? `<div>End: ${esc(addressLine)}</div>` : ""}
      ${order.paymentMethod ? `<div>Pagamento: ${esc(order.paymentMethod)}</div>` : ""}
      ${changeFor ? `<div>Troco para: R$ ${Number(changeFor).toFixed(2)}</div>` : ""}
      <div class="dashed"></div>
      <div class="bold">ITENS</div>
      ${itemsHtml}
      <div class="dashed"></div>
      <div class="flex"><span>Subtotal:</span><span>R$ ${Number(order.subtotal || 0).toFixed(2)}</span></div>
      ${Number(order.deliveryFee) > 0 ? `<div class="flex"><span>Entrega:</span><span>R$ ${Number(order.deliveryFee).toFixed(2)}</span></div>` : ""}
      ${Number(order.discount) > 0 ? `<div class="flex"><span>Desconto:</span><span>-R$ ${Number(order.discount).toFixed(2)}</span></div>` : ""}
      <div class="flex bold large"><span>TOTAL:</span><span>R$ ${Number(order.total).toFixed(2)}</span></div>
      ${order.notes ? `<div class="dashed"></div><div class="bold">OBSERVAÇÕES:</div><div>${esc(order.notes)}</div>` : ""}
      <div class="dashed"></div>
      <div class="center">Obrigado pela preferência!</div>
      <div style="height:12mm"></div>
    </body></html>
  `;
}

export function printReceiptHTML(
  order: ReceiptOrder,
  options: { printerName?: string; copies?: number; paperWidth?: number } = {}
) {
  const paperWidth = options.paperWidth || 80;
  const html = buildReceiptHTML(order, paperWidth);

  if ((window as any).electronAPI?.printHTML) {
    (window as any).electronAPI.printHTML({
      html,
      printerName: options.printerName,
      copies: options.copies || 1,
      paperWidth,
    });
    return;
  }

  const win = window.open("", "_blank", "width=400,height=600");
  if (win) {
    win.document.write(html + `<script>window.onload=()=>{window.print();setTimeout(()=>window.close(),500);}</script>`);
    win.document.close();
  } else {
    alert("Por favor, habilite popups para imprimir.");
  }
}