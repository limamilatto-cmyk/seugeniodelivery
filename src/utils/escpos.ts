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

// ── Basic Commands ──

export function buildInitialize(): Uint8Array {
  return cmd(ESC, 0x40); // ESC @
}

export function buildCenterAlign(): Uint8Array {
  return cmd(ESC, 0x61, 1);
}

export function buildLeftAlign(): Uint8Array {
  return cmd(ESC, 0x61, 0);
}

export function buildRightAlign(): Uint8Array {
  return cmd(ESC, 0x61, 2);
}

export function buildBoldOn(): Uint8Array {
  return cmd(ESC, 0x45, 1);
}

export function buildBoldOff(): Uint8Array {
  return cmd(ESC, 0x45, 0);
}

export function buildDoubleSize(): Uint8Array {
  return cmd(ESC, 0x21, 0x30); // ESC ! — double width+height
}

export function buildDoubleHeight(): Uint8Array {
  return cmd(ESC, 0x21, 0x10);
}

export function buildDoubleWidth(): Uint8Array {
  return cmd(ESC, 0x21, 0x20);
}

export function buildNormalSize(): Uint8Array {
  return cmd(ESC, 0x21, 0x00);
}

export function buildLineSpacingTight(): Uint8Array {
  return cmd(ESC, 0x33, 24); // ESC 3 24
}

export function buildText(text: string): Uint8Array {
  return encode(text);
}

export function buildNewLine(): Uint8Array {
  return cmd(LF);
}

export function buildLine(char: string, cols: number): Uint8Array {
  return encode(char.repeat(cols) + "\n");
}

export function buildCut(): Uint8Array {
  return cmd(GS, 0x56, 0x00); // GS V 0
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

// ── Receipt Types ──

export interface ReceiptOrder {
  orderNumber: number;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  customerAddressComplement?: string;
  customerAddressRef?: string;
  items: Array<{
    name: string;
    qty: number;
    price: number;
    notes?: string;
    extras?: Array<{ name: string; price: number }>;
  }>;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod?: string;
  changeFor?: number;
  notes?: string;
  origin?: string;
  storeName?: string;
  createdAt?: string;
  tableName?: string;
  isDelivery?: boolean;
}

export interface ReceiptOptions {
  cols?: number;       // 32 | 42 | 48
  copies?: number;     // 1-5
  footer?: string;     // Custom footer text
}

// ── Receipt Builder ──

export function buildOrderReceipt(order: ReceiptOrder, options: ReceiptOptions = {}): Uint8Array {
  const COLS = options.cols || 48;
  const copies = Math.min(5, Math.max(1, options.copies || 1));
  const footer = options.footer || "Obrigado pela preferencia!";

  const orderDate = order.createdAt
    ? new Date(order.createdAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : new Date().toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

  const PAYMENT_LABELS: Record<string, string> = {
    dinheiro: "DINHEIRO",
    pix: "PIX",
    credito: "CARTAO DE CREDITO",
    debito: "CARTAO DE DEBITO",
  };

  const buildSingleCopy = (): Uint8Array => {
    const p: Uint8Array[] = [
      buildInitialize(),
      buildLineSpacingTight(),

      // ═══ Header ═══
      buildCenterAlign(),
      buildLine("=", COLS),
      buildBoldOn(),
      buildDoubleSize(),
      buildText((order.storeName || "LOJA").toUpperCase() + "\n"),
      buildNormalSize(),
      buildBoldOff(),
      buildBoldOn(),
      buildDoubleSize(),
      buildText(`PEDIDO #${order.orderNumber}\n`),
      buildNormalSize(),
      buildBoldOff(),
      buildText(orderDate + "\n"),
      buildLine("=", COLS),

      // ═══ Order type ═══
      buildBoldOn(),
      buildDoubleHeight(),
      buildText(order.isDelivery !== false ? "** DELIVERY **\n" : "** RETIRADA **\n"),
      buildNormalSize(),
      buildBoldOff(),
      buildLine("=", COLS),

      // ═══ Customer ═══
      buildLeftAlign(),
      buildLine("-", COLS),
      buildBoldOn(),
      buildText("CLIENTE:\n"),
      buildBoldOff(),
      buildText(order.customerName + "\n"),
    ];

    if (order.customerPhone) {
      p.push(buildText(`Tel: ${order.customerPhone}\n`));
    }

    // Address (only for delivery)
    if (order.isDelivery !== false && order.customerAddress) {
      p.push(
        buildNewLine(),
        buildBoldOn(),
        buildText("ENDERECO:\n"),
        buildBoldOff(),
        buildText(order.customerAddress + "\n"),
      );
      if (order.customerAddressComplement) {
        p.push(buildText(`Compl: ${order.customerAddressComplement}\n`));
      }
      if (order.customerAddressRef) {
        p.push(buildText(`Ref: ${order.customerAddressRef}\n`));
      }
    }

    if (order.tableName) {
      p.push(buildNewLine(), buildBoldOn(), buildText(`Mesa: ${order.tableName}\n`), buildBoldOff());
    }

    // ═══ Items ═══
    p.push(
      buildLine("-", COLS),
      buildBoldOn(),
      buildText("ITENS DO PEDIDO:\n"),
      buildBoldOff(),
      buildNewLine(),
    );

    for (const item of order.items) {
      const itemTotal = item.price * item.qty;
      const priceStr = `R$ ${itemTotal.toFixed(2).replace(".", ",")}`;

      // Item line: "2x Hamburguer Especial"
      p.push(buildBoldOn(), buildText(`${item.qty}x ${item.name}\n`), buildBoldOff());

      // Price right-aligned
      p.push(buildText(padRight("", COLS - priceStr.length) + priceStr + "\n"));

      // Extras
      if (item.extras && item.extras.length > 0) {
        for (const extra of item.extras) {
          const extraPrice = `+R$ ${extra.price.toFixed(2).replace(".", ",")}`;
          p.push(buildText(`   + ${extra.name}`));
          if (extra.price > 0) {
            p.push(buildText(padRight("", Math.max(1, COLS - extra.name.length - 5 - extraPrice.length)) + extraPrice));
          }
          p.push(buildNewLine());
        }
      }

      // Item notes
      if (item.notes) {
        p.push(buildText(`   Obs: ${item.notes}\n`));
      }

      p.push(buildNewLine());
    }

    // ═══ Totals ═══
    p.push(buildLine("-", COLS));

    const addTotalLine = (label: string, value: string, bold = false) => {
      if (bold) p.push(buildBoldOn());
      p.push(buildText(padRight(label, COLS - value.length) + value + "\n"));
      if (bold) p.push(buildBoldOff());
    };

    addTotalLine("Subtotal:", `R$ ${order.subtotal.toFixed(2).replace(".", ",")}`);
    if (order.deliveryFee > 0) {
      addTotalLine("Taxa de entrega:", `R$ ${order.deliveryFee.toFixed(2).replace(".", ",")}`);
    }
    if (order.discount > 0) {
      addTotalLine("Desconto:", `-R$ ${order.discount.toFixed(2).replace(".", ",")}`);
    }

    p.push(buildLine("-", COLS));
    p.push(buildBoldOn(), buildDoubleSize());
    addTotalLine("TOTAL:", `R$ ${order.total.toFixed(2).replace(".", ",")}`);
    p.push(buildNormalSize(), buildBoldOff());

    p.push(buildNewLine());

    // Payment
    if (order.paymentMethod) {
      addTotalLine("Pagamento:", PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod.toUpperCase());
    }

    // Change
    if (order.changeFor && order.changeFor > order.total) {
      addTotalLine("Troco para:", `R$ ${order.changeFor.toFixed(2).replace(".", ",")}`);
      const changeAmount = order.changeFor - order.total;
      addTotalLine("Troco:", `R$ ${changeAmount.toFixed(2).replace(".", ",")}`);
    }

    // ═══ Notes ═══
    if (order.notes) {
      p.push(
        buildLine("-", COLS),
        buildBoldOn(),
        buildText("OBSERVACOES:\n"),
        buildBoldOff(),
        buildText(order.notes + "\n"),
      );
    }

    // ═══ Footer ═══
    p.push(
      buildNewLine(),
      buildCenterAlign(),
      buildLine("*", COLS),
      buildText(`    ${footer}\n`),
      buildLine("*", COLS),
      buildFeedAndCut(4),
    );

    return concat(...p);
  };

  // Build N copies
  if (copies <= 1) return buildSingleCopy();
  const allCopies: Uint8Array[] = [];
  for (let i = 0; i < copies; i++) {
    allCopies.push(buildSingleCopy());
  }
  return concat(...allCopies);
}

// ── Test Receipt ──

export function buildTestReceipt(options: ReceiptOptions = {}): Uint8Array {
  const COLS = options.cols || 48;
  const now = new Date().toLocaleString("pt-BR");
  return concat(
    buildInitialize(),
    buildLineSpacingTight(),
    buildCenterAlign(),
    buildLine("=", COLS),
    buildDoubleSize(),
    buildText("TESTE DE IMPRESSAO\n"),
    buildNormalSize(),
    buildLine("=", COLS),
    buildText("Impressora conectada!\n"),
    buildText(now + "\n"),
    buildText(`Largura: ${COLS} colunas\n`),
    buildLine("-", COLS),
    buildLeftAlign(),
    buildText("ABCDEFGHIJKLMNOPQRSTUVWXYZ012345\n"),
    COLS >= 42 ? buildText("6789abcdefghij\n") : buildNewLine(),
    buildLine("=", COLS),
    buildCenterAlign(),
    buildText("Teste OK!\n"),
    buildFeedAndCut(4),
  );
}
