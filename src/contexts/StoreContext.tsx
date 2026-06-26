import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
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
  StockItem,
  StockMovement,
  Ingredient,
  Motoboy,
  MotoboyStatus,
  FinancialEntry,
  FinancialType,
} from "@/types/delivery";

interface StoreContextType {
  // Orders
  orders: Order[];
  addOrder: (order: Omit<Order, "id" | "number" | "createdAt" | "updatedAt">) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  assignMotoboy: (orderId: string, motoboyId: string) => void;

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

  // Stock
  stockItems: StockItem[];
  stockMovements: StockMovement[];
  updateStock: (productId: number, quantity: number, type: StockMovement["type"], reason: string) => void;
  updateMinQuantity: (productId: number, minQuantity: number) => void;

  // Ingredients
  ingredients: Ingredient[];
  addIngredient: (ingredient: Omit<Ingredient, "id">) => void;
  updateIngredient: (id: string, updates: Partial<Ingredient>) => void;
  removeIngredient: (id: string) => void;

  // Motoboys
  motoboys: Motoboy[];
  addMotoboy: (motoboy: Omit<Motoboy, "id" | "totalDeliveries" | "earnings" | "status">) => void;
  updateMotoboy: (id: string, updates: Partial<Motoboy>) => void;
  removeMotoboy: (id: string) => void;
  setMotoboyStatus: (id: string, status: MotoboyStatus) => void;

  // Financial
  financialEntries: FinancialEntry[];
  addFinancialEntry: (entry: Omit<FinancialEntry, "id">) => void;
  updateFinancialEntry: (id: string, updates: Partial<FinancialEntry>) => void;
  removeFinancialEntry: (id: string) => void;
}

const StoreContext = createContext<StoreContextType | null>(null);

const INITIAL_PAYMENT_METHODS: PaymentMethodConfig[] = [
  { id: "dinheiro", name: "Dinheiro", icon: "💵", enabled: true, fee: 0 },
  { id: "pix", name: "PIX", icon: "📱", enabled: true, fee: 0 },
  { id: "credito", name: "Cartão de Crédito", icon: "💳", enabled: true, fee: 2.5 },
  { id: "debito", name: "Cartão de Débito", icon: "💳", enabled: true, fee: 1.5 },
];

const DELIVERY_ZONES_KEY = "seugenio:deliveryZones";

const DEFAULT_DELIVERY_ZONES: DeliveryZone[] = [
  { id: "z1", name: "Centro", fee: 0, estimatedTime: "20-30 min", active: true },
  { id: "z2", name: "Zona Norte", fee: 0, estimatedTime: "30-45 min", active: true },
  { id: "z3", name: "Zona Sul", fee: 0, estimatedTime: "30-45 min", active: true },
  { id: "z4", name: "Zona Leste", fee: 0, estimatedTime: "40-55 min", active: true },
  { id: "z5", name: "Zona Oeste", fee: 0, estimatedTime: "45-60 min", active: false },
];

function loadDeliveryZones(): DeliveryZone[] {
  if (typeof window === "undefined") return DEFAULT_DELIVERY_ZONES;
  try {
    const raw = window.localStorage.getItem(DELIVERY_ZONES_KEY);
    if (!raw) return DEFAULT_DELIVERY_ZONES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DeliveryZone[]) : DEFAULT_DELIVERY_ZONES;
  } catch {
    return DEFAULT_DELIVERY_ZONES;
  }
}

const INITIAL_ORDERS: Order[] = [];
const INITIAL_STOCK: StockItem[] = [];
const INITIAL_INGREDIENTS: Ingredient[] = [];
const INITIAL_MOTOBOYS: Motoboy[] = [];
const INITIAL_FINANCIAL: FinancialEntry[] = [];

let orderCounter = 1;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [cashRegister, setCashRegister] = useState<CashRegister | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(INITIAL_PAYMENT_METHODS);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>(() => loadDeliveryZones());

  useEffect(() => {
    try {
      window.localStorage.setItem(DELIVERY_ZONES_KEY, JSON.stringify(deliveryZones));
    } catch {
      /* ignore quota errors */
    }
  }, [deliveryZones]);
  const [stockItems, setStockItems] = useState<StockItem[]>(INITIAL_STOCK);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>(INITIAL_INGREDIENTS);
  const [motoboys, setMotoboys] = useState<Motoboy[]>(INITIAL_MOTOBOYS);
  const [financialEntries, setFinancialEntries] = useState<FinancialEntry[]>(INITIAL_FINANCIAL);

  // === Orders ===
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
    if (status === "entregue") {
      setMotoboys((prev) =>
        prev.map((m) =>
          m.activeOrderId === orderId
            ? { ...m, status: "disponivel" as MotoboyStatus, activeOrderId: undefined, totalDeliveries: m.totalDeliveries + 1 }
            : m
        )
      );
    }
  }, []);

  const assignMotoboy = useCallback((orderId: string, motoboyId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, motoboyId, updatedAt: new Date() } : o))
    );
    setMotoboys((prev) =>
      prev.map((m) =>
        m.id === motoboyId
          ? { ...m, status: "em_entrega" as MotoboyStatus, activeOrderId: orderId }
          : m
      )
    );
  }, []);

  // === Cash Register ===
  const openCashRegister = useCallback((openingBalance: number) => {
    setCashRegister({
      id: `cr-${Date.now()}`, openedAt: new Date(), openingBalance, isOpen: true, movements: [],
    });
  }, []);

  const closeCashRegister = useCallback(() => {
    setCashRegister((prev) => {
      if (!prev) return null;
      const totalMovements = prev.movements.reduce((sum, m) => sum + (m.type === "entrada" ? m.amount : -m.amount), 0);
      return { ...prev, isOpen: false, closedAt: new Date(), closingBalance: prev.openingBalance + totalMovements };
    });
  }, []);

  const addCashMovement = useCallback((movementData: Omit<CashMovement, "id" | "createdAt">) => {
    const movement: CashMovement = {
      ...movementData, id: `cm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, createdAt: new Date(),
    };
    setCashRegister((prev) => prev ? { ...prev, movements: [movement, ...prev.movements] } : null);
  }, []);

  // === Payment Methods ===
  const togglePaymentMethod = useCallback((id: PaymentMethod) => {
    setPaymentMethods((prev) => prev.map((pm) => (pm.id === id ? { ...pm, enabled: !pm.enabled } : pm)));
  }, []);

  const updatePaymentMethodFee = useCallback((id: PaymentMethod, fee: number) => {
    setPaymentMethods((prev) => prev.map((pm) => (pm.id === id ? { ...pm, fee } : pm)));
  }, []);

  // === Delivery Zones ===
  const addDeliveryZone = useCallback((zone: Omit<DeliveryZone, "id">) => {
    setDeliveryZones((prev) => [
      ...prev,
      { ...zone, id: `z-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
    ]);
  }, []);

  const updateDeliveryZone = useCallback((id: string, updates: Partial<DeliveryZone>) => {
    setDeliveryZones((prev) => prev.map((z) => (z.id === id ? { ...z, ...updates } : z)));
  }, []);

  const removeDeliveryZone = useCallback((id: string) => {
    setDeliveryZones((prev) => prev.filter((z) => z.id !== id));
  }, []);

  // === Stock ===
  const updateStock = useCallback((productId: number, quantity: number, type: StockMovement["type"], reason: string) => {
    setStockItems((prev) =>
      prev.map((s) => {
        if (s.productId !== productId) return s;
        let newQty = s.quantity;
        if (type === "entrada") newQty += quantity;
        else if (type === "saida") newQty = Math.max(0, newQty - quantity);
        else newQty = quantity;
        return { ...s, quantity: newQty, lastUpdated: new Date() };
      })
    );
    const stockItem = stockItems.find((s) => s.productId === productId);
    const movement: StockMovement = {
      id: `sm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId, productName: stockItem?.productName ?? "", type, quantity, reason, createdAt: new Date(),
    };
    setStockMovements((prev) => [movement, ...prev]);
  }, []);

  const updateMinQuantity = useCallback((productId: number, minQuantity: number) => {
    setStockItems((prev) => prev.map((s) => (s.productId === productId ? { ...s, minQuantity } : s)));
  }, []);

  // === Ingredients ===
  const addIngredient = useCallback((ingredient: Omit<Ingredient, "id">) => {
    setIngredients((prev) => [...prev, { ...ingredient, id: `ing-${Date.now()}` }]);
  }, []);

  const updateIngredient = useCallback((id: string, updates: Partial<Ingredient>) => {
    setIngredients((prev) => prev.map((i) => (i.id === id ? { ...i, ...updates } : i)));
  }, []);

  const removeIngredient = useCallback((id: string) => {
    setIngredients((prev) => prev.filter((i) => i.id !== id));
  }, []);

  // === Motoboys ===
  const addMotoboy = useCallback((motoboy: Omit<Motoboy, "id" | "totalDeliveries" | "earnings" | "status">) => {
    setMotoboys((prev) => [...prev, { ...motoboy, id: `mb-${Date.now()}`, totalDeliveries: 0, earnings: 0, status: "offline" as MotoboyStatus }]);
  }, []);

  const updateMotoboy = useCallback((id: string, updates: Partial<Motoboy>) => {
    setMotoboys((prev) => prev.map((m) => (m.id === id ? { ...m, ...updates } : m)));
  }, []);

  const removeMotoboy = useCallback((id: string) => {
    setMotoboys((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const setMotoboyStatus = useCallback((id: string, status: MotoboyStatus) => {
    setMotoboys((prev) => prev.map((m) => (m.id === id ? { ...m, status, ...(status !== "em_entrega" ? { activeOrderId: undefined } : {}) } : m)));
  }, []);

  // === Financial ===
  const addFinancialEntry = useCallback((entry: Omit<FinancialEntry, "id">) => {
    setFinancialEntries((prev) => [{ ...entry, id: `fin-${Date.now()}` }, ...prev]);
  }, []);

  const updateFinancialEntry = useCallback((id: string, updates: Partial<FinancialEntry>) => {
    setFinancialEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
  }, []);

  const removeFinancialEntry = useCallback((id: string) => {
    setFinancialEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  return (
    <StoreContext.Provider
      value={{
        orders, addOrder, updateOrderStatus, assignMotoboy,
        cashRegister, openCashRegister, closeCashRegister, addCashMovement,
        paymentMethods, togglePaymentMethod, updatePaymentMethodFee,
        deliveryZones, addDeliveryZone, updateDeliveryZone, removeDeliveryZone,
        stockItems, stockMovements, updateStock, updateMinQuantity,
        ingredients, addIngredient, updateIngredient, removeIngredient,
        motoboys, addMotoboy, updateMotoboy, removeMotoboy, setMotoboyStatus,
        financialEntries, addFinancialEntry, updateFinancialEntry, removeFinancialEntry,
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
