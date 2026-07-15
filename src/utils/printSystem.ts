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
  const isAddrObj = address && typeof address !== "string";
  const streetLine = isAddrObj
    ? [address.street, address.number].filter(Boolean).join(", ")
    : typeof address === "string"
    ? address
    : order.customerAddress || "";
  const neighborhood = isAddrObj ? address.neighborhood || "" : "";
  const reference = isAddrObj ? address.reference || address.complement || "" : (order as any).reference || "";
  const changeFor = (order as any).changeFor;
  const changeReturn =
    changeFor && Number(changeFor) > Number(order.total)
      ? Number(changeFor) - Number(order.total)
      : 0;
  const orderType = (order as any).orderType || (order as any).origin;
  const tableNumber = (order as any).tableNumber;
  const pixCode = (order as any).pixCode || (order as any).pix_code;
  const storePhone = (order as any).storePhone || (order as any).store_phone;

  const sep = `<div style="border-top:1px dashed #000;margin:6px 0"></div>`;
  const flex = (left: string, right: string, bold = false, big = false) =>
    `<div style="display:flex;justify-content:space-between;gap:6px${
      bold ? ";font-weight:bold" : ""
    }${big ? ";font-size:16px" : ""}"><span>${left}</span><span>${right}</span></div>`;
  const field = (label: string, value: string) =>
    value
      ? `<div style="display:flex;gap:8px;margin:1px 0"><b style="min-width:70px">${label}:</b><span>${esc(value)}</span></div>`
      : "";

  const itemsHtml = order.items
    .map((item: any) => {
      const lines = String(item.name || "").split("\n");
      const title = esc(lines[0]);
      const extras = lines.slice(1).map((l: string) => l.trim()).filter(Boolean);
      const addons: any[] = item.addons || item.extras || [];
      const notes: string = item.notes || item.observation || "";
      const lineTotal = (Number(item.price) * Number(item.qty)).toFixed(2);
      return (
        flex(`${item.qty}x ${title}`, `R$ ${lineTotal}`) +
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

  const rawType = tableNumber
    ? `MESA ${tableNumber}`
    : orderType
    ? String(orderType).toUpperCase()
    : "";
  const typeIcon = tableNumber
    ? "🍽️"
    : /ENTREGA|DELIVERY/.test(rawType)
    ? "🛵"
    : /BALCAO|RETIRA/.test(rawType)
    ? "🛍️"
    : "";
  const typeBadge = rawType
    ? `<div style="display:flex;align-items:center;gap:6px;font-weight:bold">${typeIcon} <span>${esc(rawType)}</span></div>`
    : "";

  const qrBlock = pixCode
    ? `<div style="text-align:center">
        <img src="https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(
          String(pixCode)
        )}" style="width:110px;height:110px" />
        <div style="font-size:10px;letter-spacing:1px">PIXCODE</div>
      </div>`
    : "";

  const obsBlock = order.notes
    ? `<div style="border:1px dashed #000;padding:6px 8px;margin:6px 0;display:flex;gap:6px;align-items:flex-start">
        <span>📝</span><div><b>OBS:</b> ${esc(order.notes)}</div>
      </div>`
    : "";

  const trocoBlock = changeFor
    ? `<div style="border:1.5px solid #000;padding:6px 10px;margin:6px 0">
        <div style="display:flex;align-items:center;gap:8px"><span>💵</span><b>TROCO PARA:</b><span style="margin-left:auto"><b>${Number(
          changeFor
        ).toFixed(2)}</b></span></div>
        ${
          changeReturn > 0
            ? `<div style="display:flex;align-items:center;gap:8px;padding-left:22px"><span>→</span><b>DEVOLVER:</b><span style="margin-left:auto"><b>R$ ${changeReturn.toFixed(
                2
              )}</b></span></div>`
            : ""
        }
      </div>`
    : "";

  return `
    <div style="font-family:'Courier New',monospace;font-size:13px;line-height:1.45;color:#000">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
        <div style="flex:1">
          <div style="font-weight:bold;font-size:18px">${esc(order.storeName || "PEDIDO")}</div>
          ${storePhone ? `<div style="font-weight:bold">Tel: ${esc(storePhone)}</div>` : ""}
        </div>
        ${qrBlock}
      </div>
      ${sep}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <div style="font-weight:bold;font-size:16px">PEDIDO  ${esc(order.orderNumber)}</div>
        ${typeBadge}
      </div>
      <div style="margin-top:2px">${now}</div>
      ${sep}
      ${field("Cliente", order.customerName)}
      ${field("Fone", order.customerPhone || "")}
      ${field("End", streetLine)}
      ${field("Bairro", neighborhood)}
      ${field("Ref", reference)}
      ${sep}
      <div style="font-weight:bold;margin-bottom:2px">ITENS:</div>
      ${itemsHtml}
      ${sep}
      ${obsBlock}
      ${order.paymentMethod ? `<div><b>Pagamento:</b> ${esc(order.paymentMethod)}</div>` : ""}
      ${trocoBlock}
      ${sep}
      ${flex("Subtotal:", `R$ ${Number(order.subtotal || 0).toFixed(2)}`)}
      ${Number(order.deliveryFee) > 0 ? flex("Entrega:", `R$ ${Number(order.deliveryFee).toFixed(2)}`) : ""}
      ${Number(order.discount) > 0 ? flex("Desconto:", `-R$ ${Number(order.discount).toFixed(2)}`) : ""}
      ${flex("TOTAL:", `R$ ${Number(order.total).toFixed(2)}`, true, true)}
      ${sep}
      <div style="text-align:center;margin-top:6px">Obrigado pela preferência!</div>
      <div style="text-align:center;font-weight:bold">${esc(order.storeName || "")}</div>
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