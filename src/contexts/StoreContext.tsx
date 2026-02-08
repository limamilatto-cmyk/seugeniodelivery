import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type {
  Order,
  OrderStatus,
  CartItem,
  CashRegister,
  CashMovement,
  PaymentMethodConfig,
  DeliveryZone,
  PaymentMethod,
  OrderOrigin,
} from "@/types/delivery";

interface StoreContextType {
  // Orders
  orders: Order[];
  addOrder: (order: Omit<Order, "id" | "number" | "createdAt" | "updatedAt">) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;

  // Cash Register
  cashRegister: CashRegister | null;
  openCashRegister: (openingBalance: number) => void;
  closeCashRegister: () => void;
  addCashMovement: (movement: Omit<CashMovement, "id" | "createdAt">) => void;

  // Payment Methods
  paymentMethods: PaymentMethodConfig[];
  togglePaymentMethod: (id: PaymentMethod) => void;
  updatePaymentMethodFee: (id: PaymentMethod, fee: number) => void;

  // Delivery Zones
  deliveryZones: DeliveryZone[];
  addDeliveryZone: (zone: Omit<DeliveryZone, "id">) => void;
  updateDeliveryZone: (id: string, zone: Partial<DeliveryZone>) => void;
  removeDeliveryZone: (id: string) => void;
}

const StoreContext = createContext<StoreContextType | null>(null);

const INITIAL_PAYMENT_METHODS: PaymentMethodConfig[] = [
  { id: "dinheiro", name: "Dinheiro", icon: "💵", enabled: true, fee: 0 },
  { id: "pix", name: "PIX", icon: "📱", enabled: true, fee: 0 },
  { id: "credito", name: "Cartão de Crédito", icon: "💳", enabled: true, fee: 2.5 },
  { id: "debito", name: "Cartão de Débito", icon: "💳", enabled: true, fee: 1.5 },
];

const INITIAL_DELIVERY_ZONES: DeliveryZone[] = [
  { id: "z1", name: "Centro", fee: 5.0, minOrderForFree: 50, estimatedTime: "20-30 min", active: true },
  { id: "z2", name: "Zona Norte", fee: 8.0, minOrderForFree: 80, estimatedTime: "30-45 min", active: true },
  { id: "z3", name: "Zona Sul", fee: 8.0, minOrderForFree: 80, estimatedTime: "30-45 min", active: true },
  { id: "z4", name: "Zona Leste", fee: 10.0, estimatedTime: "40-55 min", active: true },
  { id: "z5", name: "Zona Oeste", fee: 12.0, estimatedTime: "45-60 min", active: false },
];

const INITIAL_ORDERS: Order[] = [
  {
    id: "ord-1", number: 1, customer: "João Silva", phone: "(11) 99999-1111",
    address: "Rua das Flores, 123 - Centro",
    items: [
      { product: { id: 1, name: "X-Burger Clássico", description: "", price: 25.9, category: "Hambúrgueres", emoji: "🍔", active: true }, qty: 2 },
      { product: { id: 6, name: "Coca-Cola 350ml", description: "", price: 6.0, category: "Bebidas", emoji: "🥤", active: true }, qty: 2 },
    ],
    status: "novo", origin: "loja", paymentMethod: "pix",
    subtotal: 63.8, deliveryFee: 5.0, discount: 0, total: 68.8,
    createdAt: new Date(Date.now() - 120000), updatedAt: new Date(Date.now() - 120000),
  },
  {
    id: "ord-2", number: 2, customer: "Maria Santos", phone: "(11) 99999-2222",
    address: "Av. Brasil, 456 - Zona Norte",
    items: [
      { product: { id: 4, name: "Pizza Margherita", description: "", price: 45.0, category: "Pizzas", emoji: "🍕", active: true }, qty: 1 },
    ],
    status: "preparando", origin: "whatsapp", paymentMethod: "credito",
    subtotal: 45.0, deliveryFee: 8.0, discount: 0, total: 53.0,
    createdAt: new Date(Date.now() - 600000), updatedAt: new Date(Date.now() - 300000),
  },
  {
    id: "ord-3", number: 3, customer: "Pedro Lima", phone: "(11) 99999-3333",
    address: "Rua do Comércio, 789 - Centro",
    items: [
      { product: { id: 2, name: "X-Bacon Especial", description: "", price: 32.9, category: "Hambúrgueres", emoji: "🥓", active: true }, qty: 1 },
      { product: { id: 8, name: "Batata Frita Grande", description: "", price: 18.0, category: "Acompanhamentos", emoji: "🍟", active: true }, qty: 1 },
      { product: { id: 7, name: "Suco Natural 500ml", description: "", price: 10.0, category: "Bebidas", emoji: "🧃", active: true }, qty: 2 },
    ],
    status: "saiu_entrega", origin: "loja", paymentMethod: "dinheiro",
    subtotal: 70.9, deliveryFee: 5.0, discount: 0, total: 75.9,
    createdAt: new Date(Date.now() - 1500000), updatedAt: new Date(Date.now() - 900000),
  },
  {
    id: "ord-4", number: 4, customer: "Ana Costa", phone: "(11) 99999-4444",
    items: [
      { product: { id: 3, name: "X-Salada", description: "", price: 28.9, category: "Hambúrgueres", emoji: "🥗", active: true }, qty: 1 },
    ],
    status: "entregue", origin: "pdv", paymentMethod: "debito",
    subtotal: 28.9, deliveryFee: 0, discount: 0, total: 28.9,
    createdAt: new Date(Date.now() - 2700000), updatedAt: new Date(Date.now() - 1800000),
  },
];

let orderCounter = 5;
let zoneCounter = 6;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [cashRegister, setCashRegister] = useState<CashRegister | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(INITIAL_PAYMENT_METHODS);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>(INITIAL_DELIVERY_ZONES);

  const addOrder = useCallback((orderData: Omit<Order, "id" | "number" | "createdAt" | "updatedAt">) => {
    const now = new Date();
    const newOrder: Order = {
      ...orderData,
      id: `ord-${Date.now()}`,
      number: orderCounter++,
      createdAt: now,
      updatedAt: now,
    };
    setOrders((prev) => [newOrder, ...prev]);

    // Add cash movement if register is open
    if (cashRegister?.isOpen) {
      addCashMovement({
        type: "entrada",
        amount: newOrder.total,
        description: `Pedido #${newOrder.number} - ${newOrder.customer}`,
        paymentMethod: newOrder.paymentMethod,
        orderId: newOrder.id,
      });
    }

    return newOrder;
  }, [cashRegister]);

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status, updatedAt: new Date() } : o))
    );
  }, []);

  const openCashRegister = useCallback((openingBalance: number) => {
    setCashRegister({
      id: `cr-${Date.now()}`,
      openedAt: new Date(),
      openingBalance,
      isOpen: true,
      movements: [],
    });
  }, []);

  const closeCashRegister = useCallback(() => {
    setCashRegister((prev) => {
      if (!prev) return null;
      const totalMovements = prev.movements.reduce(
        (sum, m) => sum + (m.type === "entrada" ? m.amount : -m.amount),
        0
      );
      return {
        ...prev,
        isOpen: false,
        closedAt: new Date(),
        closingBalance: prev.openingBalance + totalMovements,
      };
    });
  }, []);

  const addCashMovement = useCallback((movementData: Omit<CashMovement, "id" | "createdAt">) => {
    const movement: CashMovement = {
      ...movementData,
      id: `cm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date(),
    };
    setCashRegister((prev) => {
      if (!prev) return null;
      return { ...prev, movements: [movement, ...prev.movements] };
    });
  }, []);

  const togglePaymentMethod = useCallback((id: PaymentMethod) => {
    setPaymentMethods((prev) =>
      prev.map((pm) => (pm.id === id ? { ...pm, enabled: !pm.enabled } : pm))
    );
  }, []);

  const updatePaymentMethodFee = useCallback((id: PaymentMethod, fee: number) => {
    setPaymentMethods((prev) =>
      prev.map((pm) => (pm.id === id ? { ...pm, fee } : pm))
    );
  }, []);

  const addDeliveryZone = useCallback((zone: Omit<DeliveryZone, "id">) => {
    setDeliveryZones((prev) => [...prev, { ...zone, id: `z${zoneCounter++}` }]);
  }, []);

  const updateDeliveryZone = useCallback((id: string, updates: Partial<DeliveryZone>) => {
    setDeliveryZones((prev) =>
      prev.map((z) => (z.id === id ? { ...z, ...updates } : z))
    );
  }, []);

  const removeDeliveryZone = useCallback((id: string) => {
    setDeliveryZones((prev) => prev.filter((z) => z.id !== id));
  }, []);

  return (
    <StoreContext.Provider
      value={{
        orders, addOrder, updateOrderStatus,
        cashRegister, openCashRegister, closeCashRegister, addCashMovement,
        paymentMethods, togglePaymentMethod, updatePaymentMethodFee,
        deliveryZones, addDeliveryZone, updateDeliveryZone, removeDeliveryZone,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
