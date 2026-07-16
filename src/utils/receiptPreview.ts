import type { ReceiptOrder } from "./escpos";

export const PREVIEW_ENABLED_KEY = "printer_preview_enabled";

export function isReceiptPreviewEnabled(): boolean {
  try {
    return localStorage.getItem(PREVIEW_ENABLED_KEY) === "1";
  } catch {
    return false;
  }
}

export function setReceiptPreviewEnabled(v: boolean) {
  try {
    localStorage.setItem(PREVIEW_ENABLED_KEY, v ? "1" : "0");
  } catch {}
}

type Resolver = (confirmed: boolean) => void;

export interface ReceiptPreviewRequest {
  order: ReceiptOrder;
  paperWidth: number;
  title?: string;
  showActions?: boolean;
  resolve: Resolver;
}

type Listener = (req: ReceiptPreviewRequest) => void;

let listener: Listener | null = null;

export function subscribeReceiptPreview(l: Listener): () => void {
  listener = l;
  return () => {
    if (listener === l) listener = null;
  };
}

export function requestReceiptPreview(
  order: ReceiptOrder,
  paperWidth: number = 80,
  opts: { title?: string; showActions?: boolean } = {}
): Promise<boolean> {
  if (!listener) return Promise.resolve(true);
  return new Promise<boolean>((resolve) => {
    listener!({
      order,
      paperWidth,
      title: opts.title,
      showActions: opts.showActions ?? true,
      resolve,
    });
  });
}

export function buildSampleOrder(storeName?: string): ReceiptOrder {
  return {
    orderNumber: 42,
    customerName: "João da Silva",
    customerPhone: "(21) 99999-1234",
    customerAddress: "Rua das Flores, 123",
    items: [
      { name: "X-Burger Especial", qty: 2, price: 28.9 },
      { name: "Batata Frita G", qty: 1, price: 18.5, addons: [{ name: "Cheddar", qty: 1, price: 4 }] },
      { name: "Coca-Cola 2L", qty: 1, price: 12 },
    ],
    subtotal: 88.3,
    deliveryFee: 6,
    discount: 0,
    total: 94.3,
    paymentMethod: "Dinheiro",
    notes: "Sem cebola no lanche, por favor.",
    origin: "Delivery",
    storeName: storeName || "Sua Loja",
    ...( { changeFor: 100, address: { street: "Rua das Flores", number: "123", neighborhood: "Centro", reference: "Portão azul" } } as any ),
  };
}