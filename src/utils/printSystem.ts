 import { ReceiptOrder } from "./escpos";
 
function esc(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function buildReceiptHTML(order: ReceiptOrder, paperWidth: number = 80): string {
  const now = new Date().toLocaleString("pt-BR");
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

  const sep = "------------------------------------------";
  const flex = (left: string, right: string, bold = false, big = false) =>
    `<div style="display:flex;justify-content:space-between;gap:6px${
      bold ? ";font-weight:bold" : ""
    }${big ? ";font-size:14px" : ""}"><span>${left}</span><span>${right}</span></div>`;

  const itemsHtml = order.items
    .map((item: any) => {
      const lines = String(item.name || "").split("\n");
      const title = esc(lines[0]);
      const extras = lines.slice(1).map((l: string) => l.trim()).filter(Boolean);
      const addons: any[] = item.addons || item.extras || [];
      const notes: string = item.notes || item.observation || "";
      const lineTotal = (Number(item.price) * Number(item.qty)).toFixed(2);
      return (
        flex(`${item.qty}x ${title}`, `R$ ${lineTotal}`, true) +
        extras.map((l) => `<div style="padding-left:14px">• ${esc(l)}</div>`).join("") +
        addons
          .map(
            (a: any) =>
              `<div style="padding-left:14px">+ ${esc(a.name || a)}${
                a.price ? ` (R$ ${Number(a.price).toFixed(2)})` : ""
              }</div>`
          )
          .join("") +
        (notes ? `<div style="padding-left:14px;font-style:italic">Obs: ${esc(notes)}</div>` : "")
      );
    })
    .join("");

  const typeLabel = tableNumber
    ? `MESA ${esc(tableNumber)}`
    : orderType
    ? esc(String(orderType).toUpperCase())
    : "";

  return `
    <div style="font-family:monospace;font-size:12px;line-height:1.35">
      <div style="text-align:center;font-weight:bold;font-size:16px">${esc(order.storeName || "PEDIDO")}</div>
      <div style="text-align:center;font-weight:bold;font-size:13px">*** PEDIDO #${esc(order.orderNumber)} ***</div>
      <div style="text-align:center;font-size:11px">${now}</div>
      <div>${sep}</div>
      <div><b>Pedido:</b> #${esc(order.orderNumber)}${typeLabel ? ` (${typeLabel})` : ""}</div>
      <div><b>Cliente:</b> ${esc(order.customerName)}</div>
      ${order.customerPhone ? `<div><b>Telefone:</b> ${esc(order.customerPhone)}</div>` : ""}
      ${addressLine ? `<div><b>Endereço:</b> ${esc(addressLine)}</div>` : ""}
      ${tableNumber ? `<div><b>Mesa:</b> ${esc(tableNumber)}</div>` : ""}
      ${order.paymentMethod ? `<div><b>Pagamento:</b> ${esc(order.paymentMethod)}</div>` : ""}
      ${changeFor ? `<div><b>Troco para:</b> R$ ${Number(changeFor).toFixed(2)}</div>` : ""}
      <div>${sep}</div>
      <div><b>ITENS</b></div>
      ${itemsHtml}
      <div>${sep}</div>
      ${flex("Subtotal:", `R$ ${Number(order.subtotal || 0).toFixed(2)}`)}
      ${Number(order.deliveryFee) > 0 ? flex("Entrega:", `R$ ${Number(order.deliveryFee).toFixed(2)}`) : ""}
      ${Number(order.discount) > 0 ? flex("Desconto:", `-R$ ${Number(order.discount).toFixed(2)}`) : ""}
      ${flex("TOTAL:", `R$ ${Number(order.total).toFixed(2)}`, true, true)}
      <div>${sep}</div>
      ${order.notes ? `<div><b>OBSERVAÇÕES:</b> ${esc(order.notes)}</div>` : ""}
      <div style="text-align:center;margin-top:6px">Obrigado pela preferência!</div>
      <div style="text-align:center;font-size:10px">-------- fim do pedido --------</div>
    </div>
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
    const shell = `<html><head><meta charset="utf-8"><style>
      @page { margin: 0; size: ${paperWidth}mm auto; }
      body { font-family: monospace; font-size: 12px; margin: 4px; width: ${paperWidth - 4}mm; }
    </style></head><body>${html}<script>window.onload=()=>{window.print();setTimeout(()=>window.close(),500);}</script></body></html>`;
    win.document.write(shell);
    win.document.close();
  } else {
    alert("Por favor, habilite popups para imprimir.");
  }
}