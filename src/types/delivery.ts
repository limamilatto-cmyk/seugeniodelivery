export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  emoji: string;
  active: boolean;
}

export interface CartItem {
  product: Product;
  qty: number;
  notes?: string;
}

export type OrderStatus = "novo" | "preparando" | "saiu_entrega" | "entregue" | "cancelado";
export type OrderOrigin = "loja" | "pdv" | "telefone" | "whatsapp";
export type PaymentMethod = "dinheiro" | "pix" | "credito" | "debito";

export interface Order {
  id: string;
  number: number;
  items: CartItem[];
  status: OrderStatus;
  origin: OrderOrigin;
  customer: string;
  phone?: string;
  address?: string;
  paymentMethod: PaymentMethod;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  createdAt: Date;
  updatedAt: Date;
  notes?: string;
  motoboyId?: string;
}

export interface CashRegister {
  id: string;
  openedAt: Date;
  closedAt?: Date;
  openingBalance: number;
  closingBalance?: number;
  isOpen: boolean;
  movements: CashMovement[];
}

export interface CashMovement {
  id: string;
  type: "entrada" | "saida";
  amount: number;
  description: string;
  paymentMethod: PaymentMethod;
  orderId?: string;
  createdAt: Date;
}

export interface PaymentMethodConfig {
  id: PaymentMethod;
  name: string;
  icon: string;
  enabled: boolean;
  fee?: number;
}

export interface DeliveryZone {
  id: string;
  name: string;
  fee: number;
  minOrderForFree?: number;
  estimatedTime: string;
  active: boolean;
}

// ===== Phase 3 Types =====

export interface StockItem {
  productId: number;
  productName: string;
  emoji: string;
  quantity: number;
  minQuantity: number;
  unit: string;
  lastUpdated: Date;
}

export interface StockMovement {
  id: string;
  productId: number;
  productName: string;
  type: "entrada" | "saida" | "ajuste";
  quantity: number;
  reason: string;
  createdAt: Date;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  minQuantity: number;
  cost: number;
  supplier?: string;
  productIds: number[];
}

export type MotoboyStatus = "disponivel" | "em_entrega" | "offline";

export interface Motoboy {
  id: string;
  name: string;
  phone: string;
  vehicle: string;
  licensePlate?: string;
  status: MotoboyStatus;
  totalDeliveries: number;
  commissionRate: number;
  earnings: number;
  activeOrderId?: string;
}

export type FinancialType = "receita" | "despesa";

export interface FinancialEntry {
  id: string;
  type: FinancialType;
  category: string;
  description: string;
  amount: number;
  date: Date;
  paid: boolean;
  dueDate?: Date;
  orderId?: string;
}

export const MOTOBOY_STATUS_LABELS: Record<MotoboyStatus, string> = {
  disponivel: "Disponível",
  em_entrega: "Em Entrega",
  offline: "Offline",
};

export const MOTOBOY_STATUS_COLORS: Record<MotoboyStatus, string> = {
  disponivel: "bg-success text-success-foreground",
  em_entrega: "bg-warning text-warning-foreground",
  offline: "bg-muted text-muted-foreground",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  novo: "Novo",
  preparando: "Preparando",
  saiu_entrega: "Saiu p/ Entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  novo: "bg-info text-info-foreground",
  preparando: "bg-warning text-warning-foreground",
  saiu_entrega: "bg-primary text-primary-foreground",
  entregue: "bg-success text-success-foreground",
  cancelado: "bg-destructive text-destructive-foreground",
};

export const MOCK_PRODUCTS: Product[] = [
  { id: 1, name: "X-Burger Clássico", description: "Pão, hambúrguer 150g, queijo, alface, tomate", price: 25.9, category: "Hambúrgueres", emoji: "🍔", active: true },
  { id: 2, name: "X-Bacon Especial", description: "Pão, hambúrguer 200g, bacon crocante, queijo cheddar", price: 32.9, category: "Hambúrgueres", emoji: "🥓", active: true },
  { id: 3, name: "X-Salada", description: "Pão, hambúrguer 150g, queijo, alface, tomate, cebola", price: 28.9, category: "Hambúrgueres", emoji: "🥗", active: true },
  { id: 4, name: "Pizza Margherita", description: "Molho de tomate, mozzarella, manjericão fresco", price: 45.0, category: "Pizzas", emoji: "🍕", active: true },
  { id: 5, name: "Pizza Calabresa", description: "Molho, mozzarella, calabresa fatiada, cebola", price: 42.0, category: "Pizzas", emoji: "🍕", active: true },
  { id: 6, name: "Coca-Cola 350ml", description: "Refrigerante gelado", price: 6.0, category: "Bebidas", emoji: "🥤", active: true },
  { id: 7, name: "Suco Natural 500ml", description: "Laranja, limão ou maracujá", price: 10.0, category: "Bebidas", emoji: "🧃", active: true },
  { id: 8, name: "Batata Frita Grande", description: "Porção generosa com molho especial", price: 18.0, category: "Acompanhamentos", emoji: "🍟", active: true },
  { id: 9, name: "Onion Rings", description: "Anéis de cebola empanados e crocantes", price: 15.0, category: "Acompanhamentos", emoji: "🧅", active: true },
  { id: 10, name: "Brownie com Sorvete", description: "Brownie quentinho com bola de sorvete", price: 16.0, category: "Sobremesas", emoji: "🍫", active: true },
  { id: 11, name: "Milkshake", description: "Chocolate, morango ou baunilha", price: 14.0, category: "Bebidas", emoji: "🥛", active: true },
  { id: 12, name: "Água Mineral 500ml", description: "Com ou sem gás", price: 4.0, category: "Bebidas", emoji: "💧", active: true },
];

export const REVENUE_CATEGORIES = ["Vendas", "Delivery", "Outros"];
export const EXPENSE_CATEGORIES = ["Fornecedores", "Salários", "Aluguel", "Marketing", "Utilidades", "Manutenção", "Outros"];

// ===== Phase 4 Types =====

export type CouponType = "percentual" | "valor_fixo" | "frete_gratis";

export interface Coupon {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  minOrder?: number;
  maxUses: number;
  usedCount: number;
  validFrom: Date;
  validUntil: Date;
  active: boolean;
  description?: string;
}

export const COUPON_TYPE_LABELS: Record<CouponType, string> = {
  percentual: "Percentual",
  valor_fixo: "Valor Fixo",
  frete_gratis: "Frete Grátis",
};

export interface LoyaltyConfig {
  pointsPerReal: number;
  redeemPointsMin: number;
  redeemValue: number;
  active: boolean;
}

export interface LoyaltyCustomer {
  id: string;
  name: string;
  phone: string;
  points: number;
  totalSpent: number;
  totalOrders: number;
  lastOrder?: Date;
}

export type BannerPosition = "topo" | "cardapio" | "checkout";

export interface Banner {
  id: string;
  title: string;
  description?: string;
  imageUrl?: string;
  position: BannerPosition;
  linkUrl?: string;
  active: boolean;
  startDate: Date;
  endDate?: Date;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  sentAt: Date;
  targetAudience: "todos" | "clientes_ativos" | "inativos";
  channel: "push" | "whatsapp" | "email";
  status: "rascunho" | "enviada";
}

export interface Review {
  id: string;
  orderId: string;
  orderNumber: number;
  customer: string;
  rating: number;
  comment?: string;
  reply?: string;
  createdAt: Date;
}

export interface IntegrationConfig {
  id: string;
  name: string;
  type: "whatsapp" | "impressora" | "webhook";
  enabled: boolean;
  config: Record<string, string>;
  description: string;
}

export interface StoreSettings {
  name: string;
  phone: string;
  address: string;
  openingHours: string;
  deliveryActive: boolean;
  pickupActive: boolean;
  minOrder: number;
  estimatedPrepTime: string;
  slug?: string;
}
