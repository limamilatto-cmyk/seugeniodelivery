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
  items: Array<{ name: string; qty: number; price: number; notes?: string }>;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod?: string;
  notes?: string;
  origin?: string;
  storeName?: string;
  createdAt?: string;
  tableName?: string;
}

const COLS = 32; // 58mm printers typically have 32 cols; 80mm have 42

export function buildOrderReceipt(order: ReceiptOrder): Uint8Array {
  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleString("pt-BR")
    : new Date().toLocaleString("pt-BR");

  const ORIGIN_LABELS: Record<string, string> = {
    loja: "Loja Online",
    pdv: "PDV",
    telefone: "Telefone",
    whatsapp: "WhatsApp",
    mesa: "Mesa",
  };

  const PAYMENT_LABELS: Record<string, string> = {
    dinheiro: "Dinheiro",
    pix: "PIX",
    credito: "Cartão de Crédito",
    debito: "Cartão de Débito",
  };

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
    buildDoubleSize(),
    buildText(`PEDIDO #${order.orderNumber}\n`),
    buildNormalSize(),
    buildBoldOff(),
    buildText(orderDate + "\n"),
    buildDashedLine(COLS),
    // Customer info
    buildLeftAlign(),
    buildBoldOn(),
    buildText(`Cliente: ${order.customerName}\n`),
    buildBoldOff(),
  ];

  if (order.customerPhone) {
    parts.push(buildText(`Tel: ${order.customerPhone}\n`));
  }
  if (order.customerAddress) {
    parts.push(buildText(`End: ${order.customerAddress}\n`));
  }
  if (order.tableName) {
    parts.push(buildBoldOn(), buildText(`Mesa: ${order.tableName}\n`), buildBoldOff());
  }
  if (order.origin) {
    parts.push(buildText(`Origem: ${ORIGIN_LABELS[order.origin] || order.origin}\n`));
  }
  if (order.paymentMethod) {
    parts.push(buildText(`Pagamento: ${PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}\n`));
  }

  parts.push(buildDashedLine(COLS));
  parts.push(buildBoldOn(), buildText("ITENS:\n"), buildBoldOff());

  for (const item of order.items) {
    const name = `${item.qty}x ${item.name}`;
    const price = `R$${(item.price * item.qty).toFixed(2)}`;
    const nameCol = COLS - price.length - 1;
    // Handle multi-line item names (addons)
    const nameLines = name.split("\n");
    if (nameLines.length === 1) {
      parts.push(buildText(padRight(name, nameCol) + " " + price + "\n"));
    } else {
      parts.push(buildText(padRight(nameLines[0], nameCol) + " " + price + "\n"));
      for (let i = 1; i < nameLines.length; i++) {
        parts.push(buildText(nameLines[i] + "\n"));
      }
    }
    if (item.notes) {
      parts.push(buildText(`  * ${item.notes}\n`));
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
