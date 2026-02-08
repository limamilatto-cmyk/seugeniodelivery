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
