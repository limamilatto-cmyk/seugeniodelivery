// ESC/POS command builder for thermal printers

const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

const encoder = new TextEncoder();

function encode(text: string): Uint8Array {
  return encoder.encode(text);
}

function cmd(...bytes: number[]): Uint8Array {
  return new Uint8Array(bytes);
}

export function buildInitialize(): Uint8Array {
  return cmd(ESC, 0x40); // ESC @ — initialize printer
}

export function buildCenterAlign(): Uint8Array {
  return cmd(ESC, 0x61, 1); // ESC a 1
}

export function buildLeftAlign(): Uint8Array {
  return cmd(ESC, 0x61, 0); // ESC a 0
}

export function buildBoldOn(): Uint8Array {
  return cmd(ESC, 0x45, 1);
}

export function buildBoldOff(): Uint8Array {
  return cmd(ESC, 0x45, 0);
}

export function buildDoubleSize(): Uint8Array {
  return cmd(GS, 0x21, 0x11); // GS ! — double width+height
}

export function buildNormalSize(): Uint8Array {
  return cmd(GS, 0x21, 0x00);
}

export function buildText(text: string): Uint8Array {
  return encode(text);
}

export function buildNewLine(): Uint8Array {
  return cmd(LF);
}

export function buildDashedLine(cols = 32): Uint8Array {
  return encode("-".repeat(cols) + "\n");
}

export function buildCut(): Uint8Array {
  return cmd(GS, 0x56, 0x00); // GS V 0 — full cut
}

export function buildFeedAndCut(lines = 3): Uint8Array {
  const feed = new Uint8Array(lines).fill(LF);
  const cut = buildCut();
  const result = new Uint8Array(feed.length + cut.length);
  result.set(feed);
  result.set(cut, feed.length);
  return result;
}

function concat(...arrays: Uint8Array[]): Uint8Array {
  const totalLength = arrays.reduce((sum, a) => sum + a.length, 0);
  const result = new Uint8Array(totalLength);
  let offset = 0;
  for (const arr of arrays) {
    result.set(arr, offset);
    offset += arr.length;
  }
  return result;
}

function padRight(text: string, len: number): string {
  return text.length >= len ? text.substring(0, len) : text + " ".repeat(len - text.length);
}

function padLeft(text: string, len: number): string {
  return text.length >= len ? text.substring(0, len) : " ".repeat(len - text.length) + text;
}

export interface ReceiptOrder {
  orderNumber: number;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  items: Array<{ 
    name: string; 
    qty: number; 
    price: number; 
    print_role?: string;
    description?: string;
    addons?: Array<{ name: string; qty: number; price: number }>;
  }>;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod?: string;
  notes?: string;
  origin?: string;
  storeName?: string;
  motoboyName?: string;
}

const COLS = 32; // 58mm printers typically have 32 cols; 80mm have 42

export function buildOrderReceipt(order: ReceiptOrder): Uint8Array {
  const now = new Date().toLocaleString("pt-BR");

  const parts: Uint8Array[] = [
    buildInitialize(),
    // Store name
    buildCenterAlign(),
    buildDoubleSize(),
    buildText((order.storeName || "PEDIDO") + "\n"),
    buildNormalSize(),
    buildDashedLine(COLS),
    // Order number
    buildBoldOn(),
    buildText(`PEDIDO #${order.orderNumber}\n`),
    buildBoldOff(),
    buildText(now + "\n"),
    buildDashedLine(COLS),
    // Customer
    buildLeftAlign(),
    buildBoldOn(),
    buildText(`Cliente: ${order.customerName}\n`),
    buildBoldOff(),
  ];

  if (order.customerPhone) {
    parts.push(buildText(`Tel: ${order.customerPhone}\n`));
  }
  if (order.customerAddress) {
    parts.push(buildBoldOn(), buildText("Endereco:\n"), buildBoldOff());
    const addr = order.customerAddress;
    // wrap address into COLS chars
    for (let i = 0; i < addr.length; i += COLS) {
      parts.push(buildText(addr.substring(i, i + COLS) + "\n"));
    }
  }
  if (order.origin) {
    parts.push(buildText(`Origem: ${order.origin}\n`));
  }
  if (order.paymentMethod) {
    parts.push(buildText(`Pagamento: ${order.paymentMethod}\n`));
  }
  if (order.deliveryFee > 0) {
    parts.push(buildText(`Taxa entrega: R$${order.deliveryFee.toFixed(2)}\n`));
  }
  if (order.motoboyName) {
    parts.push(buildBoldOn(), buildText(`Motoboy: ${order.motoboyName}\n`), buildBoldOff());
  }

  // Highlight "Troco" if included in notes
  if (order.notes && /troco/i.test(order.notes)) {
    const match = order.notes.match(/troco[^|]*/i);
    if (match) {
      parts.push(buildBoldOn(), buildText(`>> ${match[0].trim()}\n`), buildBoldOff());
    }
  }

  parts.push(buildDashedLine(COLS));
  parts.push(buildBoldOn(), buildText("ITENS:\n"), buildBoldOff());

  for (const item of order.items) {
    const price = `R$${(item.price * item.qty).toFixed(2)}`;
    const firstLineName = `${item.qty}x ${item.name}`;
    
    if (firstLineName.length + price.length + 1 <= COLS) {
      parts.push(buildBoldOn(), buildText(padRight(firstLineName, COLS - price.length - 1) + " " + price + "\n"), buildBoldOff());
    } else {
      parts.push(buildBoldOn(), buildText(firstLineName + "\n"), buildBoldOff());
      parts.push(buildText(padLeft(price, COLS) + "\n"));
    }

    // Description (Details like "arroz, feijao, farofa")
    if (item.description) {
      const desc = item.description.trim();
      // Simple wrap or truncation for receipt
      parts.push(buildText("  Obs: " + desc.substring(0, COLS - 7) + "\n"));
    }

    // Addons
    if (item.addons && item.addons.length > 0) {
      for (const addon of item.addons) {
        const addonPrice = addon.price > 0 ? ` +R$${(addon.price * addon.qty).toFixed(2)}` : "";
        const addonText = `  + ${addon.name}${addon.qty > 1 ? ` x${addon.qty}` : ""}${addonPrice}`;
        parts.push(buildText(addonText.substring(0, COLS) + "\n"));
      }
    }
  }

  parts.push(buildDashedLine(COLS));

  // Totals
  const addLine = (label: string, value: string) => {
    const labelCol = COLS - value.length - 1;
    parts.push(buildText(padRight(label, labelCol) + " " + value + "\n"));
  };

  addLine("Subtotal:", `R$${order.subtotal.toFixed(2)}`);
  if (order.deliveryFee > 0) addLine("Entrega:", `R$${order.deliveryFee.toFixed(2)}`);
  if (order.discount > 0) addLine("Desconto:", `-R$${order.discount.toFixed(2)}`);

  parts.push(buildBoldOn(), buildDoubleSize());
  addLine("TOTAL:", `R$${order.total.toFixed(2)}`);
  parts.push(buildNormalSize(), buildBoldOff());

  if (order.notes) {
    parts.push(buildDashedLine(COLS));
    parts.push(buildBoldOn(), buildText("OBS:\n"), buildBoldOff());
    parts.push(buildText(order.notes + "\n"));
  }

  parts.push(buildDashedLine(COLS));
  parts.push(buildCenterAlign(), buildText("Obrigado pela preferencia!\n"));
  parts.push(buildFeedAndCut(4));

  return concat(...parts);
}

export function buildTestReceipt(): Uint8Array {
  const now = new Date().toLocaleString("pt-BR");
  return concat(
    buildInitialize(),
    buildCenterAlign(),
    buildDoubleSize(),
    buildText("TESTE DE IMPRESSAO\n"),
    buildNormalSize(),
    buildDashedLine(COLS),
    buildText("Impressora conectada!\n"),
    buildText(now + "\n"),
    buildDashedLine(COLS),
    buildFeedAndCut(4)
  );
}
