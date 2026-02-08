import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type {
  Coupon,
  CouponType,
  LoyaltyConfig,
  LoyaltyCustomer,
  Banner,
  BannerPosition,
  Notification,
  Review,
  IntegrationConfig,
  StoreSettings,
} from "@/types/delivery";

interface Phase4ContextType {
  // Coupons
  coupons: Coupon[];
  addCoupon: (coupon: Omit<Coupon, "id" | "usedCount">) => void;
  updateCoupon: (id: string, updates: Partial<Coupon>) => void;
  removeCoupon: (id: string) => void;
  toggleCoupon: (id: string) => void;

  // Loyalty
  loyaltyConfig: LoyaltyConfig;
  updateLoyaltyConfig: (config: Partial<LoyaltyConfig>) => void;
  loyaltyCustomers: LoyaltyCustomer[];
  addLoyaltyPoints: (customerId: string, points: number) => void;
  redeemPoints: (customerId: string, points: number) => void;

  // Marketing
  banners: Banner[];
  addBanner: (banner: Omit<Banner, "id">) => void;
  updateBanner: (id: string, updates: Partial<Banner>) => void;
  removeBanner: (id: string) => void;
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, "id" | "sentAt" | "status">) => void;
  sendNotification: (id: string) => void;
  removeNotification: (id: string) => void;

  // Reviews
  reviews: Review[];
  addReviewReply: (id: string, reply: string) => void;

  // Integrations
  integrations: IntegrationConfig[];
  toggleIntegration: (id: string) => void;
  updateIntegrationConfig: (id: string, config: Record<string, string>) => void;

  // Settings
  storeSettings: StoreSettings;
  updateStoreSettings: (settings: Partial<StoreSettings>) => void;
}

const Phase4Context = createContext<Phase4ContextType | null>(null);

const INITIAL_COUPONS: Coupon[] = [
  { id: "cup-1", code: "PRIMEIRACOMPRA", type: "percentual", value: 10, minOrder: 30, maxUses: 100, usedCount: 23, validFrom: new Date(2025, 0, 1), validUntil: new Date(2026, 11, 31), active: true, description: "Desconto para novos clientes" },
  { id: "cup-2", code: "FRETEGRATIS", type: "frete_gratis", value: 0, minOrder: 50, maxUses: 50, usedCount: 12, validFrom: new Date(2025, 0, 1), validUntil: new Date(2026, 5, 30), active: true, description: "Frete grátis em pedidos acima de R$50" },
  { id: "cup-3", code: "DESC15", type: "valor_fixo", value: 15, minOrder: 60, maxUses: 30, usedCount: 30, validFrom: new Date(2025, 0, 1), validUntil: new Date(2025, 6, 1), active: false, description: "R$15 de desconto" },
];

const INITIAL_LOYALTY_CONFIG: LoyaltyConfig = {
  pointsPerReal: 1,
  redeemPointsMin: 100,
  redeemValue: 10,
  active: true,
};

const INITIAL_LOYALTY_CUSTOMERS: LoyaltyCustomer[] = [
  { id: "lc-1", name: "João Silva", phone: "(11) 99999-1111", points: 340, totalSpent: 680, totalOrders: 12, lastOrder: new Date(Date.now() - 86400000) },
  { id: "lc-2", name: "Maria Santos", phone: "(11) 99999-2222", points: 520, totalSpent: 1040, totalOrders: 18, lastOrder: new Date(Date.now() - 172800000) },
  { id: "lc-3", name: "Pedro Lima", phone: "(11) 99999-3333", points: 150, totalSpent: 420, totalOrders: 7, lastOrder: new Date(Date.now() - 604800000) },
  { id: "lc-4", name: "Ana Costa", phone: "(11) 99999-4444", points: 80, totalSpent: 230, totalOrders: 4, lastOrder: new Date(Date.now() - 1209600000) },
];

const INITIAL_BANNERS: Banner[] = [
  { id: "ban-1", title: "🔥 Combo Família", description: "2 X-Burgers + Batata + 2 Refris por R$59,90", position: "topo", active: true, startDate: new Date(2025, 0, 1) },
  { id: "ban-2", title: "🍕 Terça da Pizza", description: "Todas as pizzas com 20% de desconto", position: "cardapio", active: true, startDate: new Date(2025, 0, 1) },
  { id: "ban-3", title: "Frete Grátis", description: "Pedidos acima de R$50 - Centro", position: "checkout", active: false, startDate: new Date(2025, 0, 1) },
];

const INITIAL_NOTIFICATIONS: Notification[] = [
  { id: "not-1", title: "Promoção de Terça!", message: "Pizzas com 20% OFF hoje! Peça agora 🍕", sentAt: new Date(Date.now() - 86400000), targetAudience: "todos", channel: "whatsapp", status: "enviada" },
  { id: "not-2", title: "Novos sabores!", message: "Experimente nossos novos hambúrgueres artesanais 🍔", sentAt: new Date(Date.now() - 259200000), targetAudience: "clientes_ativos", channel: "push", status: "enviada" },
];

const today = new Date();
const INITIAL_REVIEWS: Review[] = [
  { id: "rev-1", orderId: "ord-4", orderNumber: 4, customer: "Ana Costa", rating: 5, comment: "Excelente! Entrega rápida e comida perfeita!", createdAt: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1), reply: "Obrigado, Ana! Ficamos felizes que gostou! 😊" },
  { id: "rev-2", orderId: "ord-3", orderNumber: 3, customer: "Pedro Lima", rating: 4, comment: "Muito bom, mas a batata chegou um pouco fria.", createdAt: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2) },
  { id: "rev-3", orderId: "ord-2", orderNumber: 2, customer: "Maria Santos", rating: 5, comment: "Melhor hambúrguer da região!", createdAt: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 3) },
  { id: "rev-4", orderId: "ord-1", orderNumber: 1, customer: "João Silva", rating: 3, comment: "Pedido demorou um pouco, mas a comida estava boa.", createdAt: new Date(today.getFullYear(), today.getMonth(), today.getDate() - 4) },
];

const INITIAL_INTEGRATIONS: IntegrationConfig[] = [
  { id: "int-1", name: "WhatsApp Business", type: "whatsapp", enabled: false, config: { phone: "", apiKey: "" }, description: "Receba pedidos e envie notificações via WhatsApp" },
  { id: "int-2", name: "Impressora Térmica", type: "impressora", enabled: false, config: { ip: "", port: "9100" }, description: "Imprima pedidos automaticamente na cozinha" },
  { id: "int-3", name: "Webhook Personalizado", type: "webhook", enabled: false, config: { url: "", secret: "" }, description: "Envie dados de pedidos para sistemas externos" },
];

const INITIAL_STORE_SETTINGS: StoreSettings = {
  name: "Burger & Pizza Delivery",
  phone: "(11) 99999-0000",
  address: "Rua Principal, 100 - Centro",
  openingHours: "Ter-Dom: 18:00 - 23:00",
  deliveryActive: true,
  pickupActive: true,
  minOrder: 20,
  estimatedPrepTime: "25-40 min",
};

export function Phase4Provider({ children }: { children: ReactNode }) {
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [loyaltyConfig, setLoyaltyConfig] = useState<LoyaltyConfig>(INITIAL_LOYALTY_CONFIG);
  const [loyaltyCustomers, setLoyaltyCustomers] = useState<LoyaltyCustomer[]>(INITIAL_LOYALTY_CUSTOMERS);
  const [banners, setBanners] = useState<Banner[]>(INITIAL_BANNERS);
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFICATIONS);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [integrations, setIntegrations] = useState<IntegrationConfig[]>(INITIAL_INTEGRATIONS);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(INITIAL_STORE_SETTINGS);

  // === Coupons ===
  const addCoupon = useCallback((coupon: Omit<Coupon, "id" | "usedCount">) => {
    setCoupons((prev) => [{ ...coupon, id: `cup-${Date.now()}`, usedCount: 0 }, ...prev]);
  }, []);

  const updateCoupon = useCallback((id: string, updates: Partial<Coupon>) => {
    setCoupons((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  }, []);

  const removeCoupon = useCallback((id: string) => {
    setCoupons((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const toggleCoupon = useCallback((id: string) => {
    setCoupons((prev) => prev.map((c) => (c.id === id ? { ...c, active: !c.active } : c)));
  }, []);

  // === Loyalty ===
  const updateLoyaltyConfig = useCallback((config: Partial<LoyaltyConfig>) => {
    setLoyaltyConfig((prev) => ({ ...prev, ...config }));
  }, []);

  const addLoyaltyPoints = useCallback((customerId: string, points: number) => {
    setLoyaltyCustomers((prev) =>
      prev.map((c) => (c.id === customerId ? { ...c, points: c.points + points } : c))
    );
  }, []);

  const redeemPoints = useCallback((customerId: string, points: number) => {
    setLoyaltyCustomers((prev) =>
      prev.map((c) => (c.id === customerId ? { ...c, points: Math.max(0, c.points - points) } : c))
    );
  }, []);

  // === Marketing ===
  const addBanner = useCallback((banner: Omit<Banner, "id">) => {
    setBanners((prev) => [{ ...banner, id: `ban-${Date.now()}` }, ...prev]);
  }, []);

  const updateBanner = useCallback((id: string, updates: Partial<Banner>) => {
    setBanners((prev) => prev.map((b) => (b.id === id ? { ...b, ...updates } : b)));
  }, []);

  const removeBanner = useCallback((id: string) => {
    setBanners((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const addNotification = useCallback((notification: Omit<Notification, "id" | "sentAt" | "status">) => {
    setNotifications((prev) => [{ ...notification, id: `not-${Date.now()}`, sentAt: new Date(), status: "rascunho" as const }, ...prev]);
  }, []);

  const sendNotification = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: "enviada" as const, sentAt: new Date() } : n))
    );
  }, []);

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // === Reviews ===
  const addReviewReply = useCallback((id: string, reply: string) => {
    setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, reply } : r)));
  }, []);

  // === Integrations ===
  const toggleIntegration = useCallback((id: string) => {
    setIntegrations((prev) => prev.map((i) => (i.id === id ? { ...i, enabled: !i.enabled } : i)));
  }, []);

  const updateIntegrationConfig = useCallback((id: string, config: Record<string, string>) => {
    setIntegrations((prev) => prev.map((i) => (i.id === id ? { ...i, config: { ...i.config, ...config } } : i)));
  }, []);

  // === Settings ===
  const updateStoreSettings = useCallback((settings: Partial<StoreSettings>) => {
    setStoreSettings((prev) => ({ ...prev, ...settings }));
  }, []);

  return (
    <Phase4Context.Provider
      value={{
        coupons, addCoupon, updateCoupon, removeCoupon, toggleCoupon,
        loyaltyConfig, updateLoyaltyConfig, loyaltyCustomers, addLoyaltyPoints, redeemPoints,
        banners, addBanner, updateBanner, removeBanner,
        notifications, addNotification, sendNotification, removeNotification,
        reviews, addReviewReply,
        integrations, toggleIntegration, updateIntegrationConfig,
        storeSettings, updateStoreSettings,
      }}
    >
      {children}
    </Phase4Context.Provider>
  );
}

export function usePhase4() {
  const ctx = useContext(Phase4Context);
  if (!ctx) throw new Error("usePhase4 must be used within Phase4Provider");
  return ctx;
}
