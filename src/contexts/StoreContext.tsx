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
  StockItem,
  StockMovement,
  Ingredient,
  Motoboy,
  MotoboyStatus,
  FinancialEntry,
  FinancialType,
} from "@/types/delivery";
import { MOCK_PRODUCTS } from "@/types/delivery";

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
      { product: MOCK_PRODUCTS[0], qty: 2 },
      { product: MOCK_PRODUCTS[5], qty: 2 },
    ],
    status: "novo", origin: "loja", paymentMethod: "pix",
    subtotal: 63.8, deliveryFee: 5.0, discount: 0, total: 68.8,
    createdAt: new Date(Date.now() - 120000), updatedAt: new Date(Date.now() - 120000),
  },
  {
    id: "ord-2", number: 2, customer: "Maria Santos", phone: "(11) 99999-2222",
    address: "Av. Brasil, 456 - Zona Norte",
    items: [{ product: MOCK_PRODUCTS[3], qty: 1 }],
    status: "preparando", origin: "whatsapp", paymentMethod: "credito",
    subtotal: 45.0, deliveryFee: 8.0, discount: 0, total: 53.0,
    createdAt: new Date(Date.now() - 600000), updatedAt: new Date(Date.now() - 300000),
  },
  {
    id: "ord-3", number: 3, customer: "Pedro Lima", phone: "(11) 99999-3333",
    address: "Rua do Comércio, 789 - Centro",
    items: [
      { product: MOCK_PRODUCTS[1], qty: 1 },
      { product: MOCK_PRODUCTS[7], qty: 1 },
      { product: MOCK_PRODUCTS[6], qty: 2 },
    ],
    status: "saiu_entrega", origin: "loja", paymentMethod: "dinheiro",
    subtotal: 70.9, deliveryFee: 5.0, discount: 0, total: 75.9,
    createdAt: new Date(Date.now() - 1500000), updatedAt: new Date(Date.now() - 900000),
  },
  {
    id: "ord-4", number: 4, customer: "Ana Costa", phone: "(11) 99999-4444",
    items: [{ product: MOCK_PRODUCTS[2], qty: 1 }],
    status: "entregue", origin: "pdv", paymentMethod: "debito",
    subtotal: 28.9, deliveryFee: 0, discount: 0, total: 28.9,
    createdAt: new Date(Date.now() - 2700000), updatedAt: new Date(Date.now() - 1800000),
  },
];

const INITIAL_STOCK: StockItem[] = MOCK_PRODUCTS.map((p) => ({
  productId: p.id,
  productName: p.name,
  emoji: p.emoji,
  quantity: Math.floor(Math.random() * 50) + 5,
  minQuantity: 10,
  unit: p.category === "Bebidas" ? "un" : "un",
  lastUpdated: new Date(),
}));
// Make a couple low stock
INITIAL_STOCK[2].quantity = 3;
INITIAL_STOCK[8].quantity = 2;

const INITIAL_INGREDIENTS: Ingredient[] = [
  { id: "ing-1", name: "Pão de Hambúrguer", unit: "un", quantity: 120, minQuantity: 30, cost: 1.2, supplier: "Padaria Central", productIds: [1, 2, 3] },
  { id: "ing-2", name: "Hambúrguer 150g", unit: "un", quantity: 80, minQuantity: 20, cost: 4.5, supplier: "Frigorífico Sul", productIds: [1, 3] },
  { id: "ing-3", name: "Hambúrguer 200g", unit: "un", quantity: 50, minQuantity: 15, cost: 6.0, supplier: "Frigorífico Sul", productIds: [2] },
  { id: "ing-4", name: "Queijo Mozzarella", unit: "kg", quantity: 8, minQuantity: 3, cost: 35.0, supplier: "Laticínios Boa Vista", productIds: [1, 2, 3, 4, 5] },
  { id: "ing-5", name: "Bacon", unit: "kg", quantity: 5, minQuantity: 2, cost: 42.0, supplier: "Frigorífico Sul", productIds: [2] },
  { id: "ing-6", name: "Massa de Pizza", unit: "un", quantity: 40, minQuantity: 10, cost: 3.0, supplier: "Padaria Central", productIds: [4, 5] },
  { id: "ing-7", name: "Molho de Tomate", unit: "L", quantity: 12, minQuantity: 4, cost: 8.0, supplier: "Distribuidora ABC", productIds: [4, 5] },
  { id: "ing-8", name: "Batata Congelada", unit: "kg", quantity: 15, minQuantity: 5, cost: 12.0, supplier: "Distribuidora ABC", productIds: [8] },
  { id: "ing-9", name: "Alface", unit: "un", quantity: 4, minQuantity: 8, cost: 2.5, supplier: "Hortifruti Fresco", productIds: [1, 3] },
];

const INITIAL_MOTOBOYS: Motoboy[] = [
  { id: "mb-1", name: "Carlos Souza", phone: "(11) 98888-1111", vehicle: "Moto", licensePlate: "ABC-1234", status: "disponivel", totalDeliveries: 128, commissionRate: 5, earnings: 1840 },
  { id: "mb-2", name: "Ricardo Oliveira", phone: "(11) 98888-2222", vehicle: "Moto", licensePlate: "DEF-5678", status: "em_entrega", totalDeliveries: 95, commissionRate: 5, earnings: 1420, activeOrderId: "ord-3" },
  { id: "mb-3", name: "Fernando Santos", phone: "(11) 98888-3333", vehicle: "Bicicleta", status: "disponivel", totalDeliveries: 42, commissionRate: 7, earnings: 580 },
  { id: "mb-4", name: "Lucas Pereira", phone: "(11) 98888-4444", vehicle: "Moto", licensePlate: "GHI-9012", status: "offline", totalDeliveries: 67, commissionRate: 5, earnings: 950 },
];

const today = new Date();
const INITIAL_FINANCIAL: FinancialEntry[] = [
  { id: "fin-1", type: "receita", category: "Vendas", description: "Vendas do dia - Delivery", amount: 1250.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 0), paid: true },
  { id: "fin-2", type: "receita", category: "Vendas", description: "Vendas do dia - Balcão", amount: 680.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 0), paid: true },
  { id: "fin-3", type: "receita", category: "Vendas", description: "Vendas delivery", amount: 1420.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1), paid: true },
  { id: "fin-4", type: "receita", category: "Vendas", description: "Vendas balcão", amount: 890.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1), paid: true },
  { id: "fin-5", type: "receita", category: "Vendas", description: "Vendas delivery", amount: 1100.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2), paid: true },
  { id: "fin-6", type: "receita", category: "Vendas", description: "Vendas balcão", amount: 750.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2), paid: true },
  { id: "fin-7", type: "receita", category: "Vendas", description: "Vendas delivery", amount: 980.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3), paid: true },
  { id: "fin-8", type: "receita", category: "Vendas", description: "Vendas balcão", amount: 620.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3), paid: true },
  { id: "fin-9", type: "receita", category: "Vendas", description: "Vendas delivery", amount: 1560.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 4), paid: true },
  { id: "fin-10", type: "receita", category: "Vendas", description: "Vendas balcão", amount: 920.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 4), paid: true },
  { id: "fin-11", type: "receita", category: "Vendas", description: "Vendas delivery", amount: 1340.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 5), paid: true },
  { id: "fin-12", type: "receita", category: "Vendas", description: "Vendas balcão", amount: 810.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 5), paid: true },
  { id: "fin-13", type: "receita", category: "Vendas", description: "Vendas delivery", amount: 1680.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6), paid: true },
  { id: "fin-14", type: "receita", category: "Vendas", description: "Vendas balcão", amount: 1020.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6), paid: true },
  { id: "fin-15", type: "despesa", category: "Fornecedores", description: "Compra de carnes - Frigorífico Sul", amount: 1200.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1), paid: true },
  { id: "fin-16", type: "despesa", category: "Fornecedores", description: "Compra de pães e massas", amount: 350.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2), paid: true },
  { id: "fin-17", type: "despesa", category: "Salários", description: "Salário equipe cozinha", amount: 4500.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 5), paid: true },
  { id: "fin-18", type: "despesa", category: "Aluguel", description: "Aluguel do espaço", amount: 3500.0, date: new Date(today.getFullYear(), today.getMonth(), 1), paid: true },
  { id: "fin-19", type: "despesa", category: "Utilidades", description: "Conta de energia", amount: 680.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 10), paid: true },
  { id: "fin-20", type: "despesa", category: "Marketing", description: "Anúncios Instagram", amount: 400.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3), paid: true },
  { id: "fin-21", type: "despesa", category: "Fornecedores", description: "Bebidas - Distribuidora", amount: 890.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate()), paid: false, dueDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7) },
  { id: "fin-22", type: "despesa", category: "Manutenção", description: "Conserto do forno", amount: 250.0, date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2), paid: false, dueDate: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 5) },
];

let orderCounter = 5;
let zoneCounter = 6;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [cashRegister, setCashRegister] = useState<CashRegister | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodConfig[]>(INITIAL_PAYMENT_METHODS);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>(INITIAL_DELIVERY_ZONES);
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
    setDeliveryZones((prev) => [...prev, { ...zone, id: `z${zoneCounter++}` }]);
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
    const product = MOCK_PRODUCTS.find((p) => p.id === productId);
    const movement: StockMovement = {
      id: `sm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId, productName: product?.name ?? "", type, quantity, reason, createdAt: new Date(),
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
