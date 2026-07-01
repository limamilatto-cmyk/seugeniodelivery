import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { useSidebar } from "@/components/ui/sidebar";
import { useOutletContext } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ShoppingBag, Plus, Minus, Search, Trash2, User, Phone, Check, PackageOpen, Maximize, Minimize, Pizza, X, MapPin, Truck, Utensils, CreditCard, QrCode, Banknote, History, UserPlus, Printer } from "lucide-react";
import { LunchSelectionPanel } from "@/components/pdv/LunchSelectionPanel";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { CurrentStore } from "@/hooks/useCurrentStore";
import { ProductEmoji } from "@/lib/productPlaceholder";
import { getNextStoreOrderNumber } from "@/utils/orderCounter";

interface PDVProduct {
  id: string;
  name: string;
  price: number;
  emoji: string;
  image_url: string | null;
  category_name: string;
  print_role?: string;
}

interface PDVCartItem {
  product: PDVProduct;
  qty: number;
  sizeName?: string;
  itemKey: string;
}

interface PizzaSize {
  id: string;
  name: string;
  sort_order: number;
  max_flavors: number;
}

interface PizzaProduct {
  id: string;
  name: string;
  emoji: string | null;
  image_url: string | null;
  category_name: string;
  category_id: string | null;
}

interface ProductPrice {
  product_id: string;
  size_id: string;
  price: number;
}

interface CategoryAddon {
  id: string;
  name: string;
  price: number;
  category_id: string;
}

interface DeliveryZone {
  id: string;
  name: string;
  fee: number;
  estimated_time: string | null;
}

interface HalfHalfState {
  firstFlavor: PizzaProduct & { price: number };
  secondFlavor: (PizzaProduct & { price: number }) | null;
  selectedBorda: CategoryAddon | null;
}

type PaymentMethod = "dinheiro" | "pix" | "credito" | "debito";
type OrderOrigin = "pdv" | "telefone" | "whatsapp" | "delivery";

const PAYMENT_OPTIONS = [
  { id: "dinheiro" as const, name: "Dinheiro", icon: "💵" },
  { id: "pix" as const, name: "PIX", icon: "📱" },
  { id: "credito" as const, name: "Crédito", icon: "💳" },
  { id: "debito" as const, name: "Débito", icon: "💳" },
];

interface PDVCategory {
  id: string;
  name: string;
  allow_half: boolean;
  emoji: string | null;
}

export default function PDVPage() {
  const { store } = useOutletContext<{ store: CurrentStore | null }>();
  const { toast } = useToast();

  const [products, setProducts] = useState<(PDVProduct & { is_lunch?: boolean })[]>([]);
  const [pizzaProducts, setPizzaProducts] = useState<PizzaProduct[]>([]);
  const [pizzaSizes, setPizzaSizes] = useState<PizzaSize[]>([]);
  const [pizzaPrices, setPizzaPrices] = useState<ProductPrice[]>([]);
  const [bordas, setBordas] = useState<CategoryAddon[]>([]);
  const [categoriesList, setCategoriesList] = useState<PDVCategory[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [pizzaSubcat, setPizzaSubcat] = useState<string | null>(null);
  const [cart, setCart] = useState<PDVCartItem[]>([]);
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("dinheiro");
  const [origin, setOrigin] = useState<OrderOrigin>("pdv");
  const [notes, setNotes] = useState("");
  const [address, setAddress] = useState("");
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([]);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState<"venda" | "historico">("venda");
  const [showPizzas, setShowPizzas] = useState(false);
  const [selectedPizzaSize, setSelectedPizzaSize] = useState<string | null>(null);
  const [selectedLunch, setSelectedLunch] = useState<PDVProduct | null>(null);
  const [halfHalf, setHalfHalf] = useState<HalfHalfState | null>(null);
  type PDVHistoryEntry = { id: string; customer: string; total: number; payment: PaymentMethod; origin: OrderOrigin; itemsCount: number; time: string; items: { name: string; qty: number; price: number }[] };
  const todayKey = new Date().toISOString().slice(0, 10);
  const historyKey = store ? `pdv_history_${store.id}_${todayKey}` : "";
  const [history, setHistory] = useState<PDVHistoryEntry[]>([]);

  useEffect(() => {
    if (!store || !historyKey) return;
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith(`pdv_history_${store.id}_`) && k !== historyKey) {
          localStorage.removeItem(k);
        }
      });
      const raw = localStorage.getItem(historyKey);
      setHistory(raw ? JSON.parse(raw) : []);
    } catch {
      setHistory([]);
    }
  }, [historyKey, store]);

  const { setOpen: setSidebarOpen } = useSidebar();
  const sidebarWasOpen = useRef(true);
  const finalizeSaleRef = useRef<() => void>(() => {});

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      sidebarWasOpen.current = true;
      setSidebarOpen(false);
      const header = document.querySelector('header.sticky');
      if (header) (header as HTMLElement).style.display = 'none';
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
        setSidebarOpen(true);
        const header = document.querySelector('header.sticky');
        if (header) (header as HTMLElement).style.display = '';
      }).catch(() => {});
    }
  }, [setSidebarOpen]);

  useEffect(() => {
    const handleChange = () => {
      const fs = !!document.fullscreenElement;
      setIsFullscreen(fs);
      if (!fs) {
        setSidebarOpen(true);
        const header = document.querySelector('header.sticky');
        if (header) (header as HTMLElement).style.display = '';
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F11") {
        e.preventDefault();
        toggleFullscreen();
      }
      if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === "TEXTAREA") return;
        e.preventDefault();
        finalizeSaleRef.current();
      }
      if (e.key === "Delete" && e.ctrlKey) {
        e.preventDefault();
        setCart([]);
      }
    };
    document.addEventListener("fullscreenchange", handleChange);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", handleChange);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [setSidebarOpen, toggleFullscreen]);

  useEffect(() => {
    if (!store) {
      setLoadingProducts(false);
      return;
    }

    const fetchAll = async () => {
      setLoadingProducts(true);
      const { data: catsData } = await supabase
        .from("store_categories")
        .select("id, name, allow_half, emoji, sort_order")
        .eq("store_id", store.id)
        .order("sort_order");

      const categoriesData = (catsData || []) as PDVCategory[];
      setCategoriesList(categoriesData);

      const pizzaCatIds = new Set(
        (categoriesData || []).filter((c: any) => c.allow_half).map((c: any) => c.id)
      );
      const catNameMap = new Map(
        (categoriesData || []).map((c: any) => [c.id, c.name])
      );

      const { data: allProducts } = await supabase
        .from("store_products")
        .select("id, name, price, emoji, image_url, category_id, print_role")
        .eq("store_id", store.id)
        .eq("is_active", true)
        .order("sort_order");

      const regularProducts: (PDVProduct & { is_lunch?: boolean })[] = [];
      const pizzaProds: PizzaProduct[] = [];

      (allProducts || []).forEach((p: any) => {
        if (p.category_id && pizzaCatIds.has(p.category_id)) {
          pizzaProds.push({
            id: p.id,
            name: p.name,
            emoji: p.emoji || "🍕",
            image_url: p.image_url || null,
            category_name: catNameMap.get(p.category_id) || "Pizza",
            category_id: p.category_id,
          });
        } else {
          regularProducts.push({
            id: p.id,
            name: p.name,
            price: Number(p.price),
            emoji: p.emoji || "🍽️",
            image_url: p.image_url || null,
            category_name: catNameMap.get(p.category_id) || "Sem categoria",
            print_role: p.print_role || 'kitchen'
          });
        }
      });

      const { data: lunchProds } = await supabase
        .from("store_lunch_products")
        .select("id, name, price")
        .eq("store_id", store.id)
        .eq("is_active", true)
        .order("sort_order");

      if (lunchProds && lunchProds.length > 0) {
        lunchProds.forEach((lp) => {
          regularProducts.push({
            id: lp.id,
            name: lp.name,
            price: Number(lp.price),
            emoji: "🍱",
            image_url: null,
            category_name: "Almoço",
            is_lunch: true
          });
        });
      }

      setProducts(regularProducts);
      setPizzaProducts(pizzaProds);

      if (pizzaProds.length > 0) {
        const pizzaCatIdArr = Array.from(pizzaCatIds);
        const [{ data: sizesData }, { data: pricesData }, { data: bordasData }] = await Promise.all([
          supabase
            .from("store_pizza_sizes")
            .select("id, name, sort_order, max_flavors")
            .eq("store_id", store.id)
            .eq("is_active", true)
            .order("sort_order"),
          supabase
            .from("store_product_prices")
            .select("product_id, size_id, price")
            .eq("store_id", store.id),
          supabase
            .from("store_category_addons")
            .select("id, name, price, category_id")
            .eq("store_id", store.id)
            .eq("is_active", true)
            .in("category_id", pizzaCatIdArr)
            .order("sort_order"),
        ]);

        const sizes = (sizesData || []) as PizzaSize[];
        setPizzaSizes(sizes);
        setPizzaPrices((pricesData || []) as ProductPrice[]);
        setBordas((bordasData || []) as CategoryAddon[]);
        if (sizes.length > 0) setSelectedPizzaSize(sizes[0].id);
      }

      const { data: zonesData } = await supabase
        .from("store_delivery_zones")
        .select("id, name, fee, estimated_time")
        .eq("store_id", store.id)
        .eq("is_active", true)
        .order("name");
      setDeliveryZones((zonesData || []) as DeliveryZone[]);

      setLoadingProducts(false);
    };

    fetchAll();

    const channel = supabase
      .channel(`pdv-sync-${store.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_products', filter: `store_id=eq.${store.id}` }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_categories', filter: `store_id=eq.${store.id}` }, () => fetchAll())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_lunch_products', filter: `store_id=eq.${store.id}` }, () => fetchAll())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [store]);

  const priceMap = useMemo(() => {
    const map = new Map<string, number>();
    pizzaPrices.forEach((p) => map.set(`${p.product_id}__${p.size_id}`, p.price));
    return map;
  }, [pizzaPrices]);

  const getPizzaPrice = (productId: string, sizeId: string) => priceMap.get(`${productId}__${sizeId}`) || 0;

  const categories = useMemo(() => {
    return ["Todos", ...categoriesList.map(c => c.name)];
  }, [categoriesList]);

  const hasLunch = useMemo(() => products.some((p: any) => p.is_lunch), [products]);

  // Categorias virtuais para o PDV (espelha a aba Categorias do admin):
  // - "Almoço" (se houver produtos de almoço ativos)
  // - "Pizza" (agrupa todas as subcategorias com allow_half)
  // - demais categorias normais, respeitando sort_order
  const displayCategories = useMemo(() => {
    const pizzaCats = categoriesList.filter((c) => c.allow_half);
    const nonPizza = categoriesList.filter((c) => !c.allow_half);

    const items: Array<{ id: string; name: string; emoji?: string | null; kind: "normal" | "pizza" | "lunch" }> = [];

    if (hasLunch) {
      items.push({ id: "__almoco__", name: "Almoço", emoji: "🍱", kind: "lunch" });
    }

    nonPizza.forEach((c) => items.push({ id: c.id, name: c.name, emoji: c.emoji, kind: "normal" }));

    if (pizzaCats.length > 0) {
      items.push({ id: "__pizza__", name: "Pizza", emoji: "🍕", kind: "pizza" });
    }

    return items;
  }, [categoriesList, hasLunch]);

  const getCategoryEmoji = (name: string, fallback?: string | null) => {
    const n = name.toLowerCase();
    if (/pizza/.test(n)) return "🍕";
    if (/lanche|burger|hamburg|sandu/.test(n)) return "🍔";
    if (/bebida|drink|suco|refri/.test(n)) return "🥤";
    if (/cerveja|chopp|alco/.test(n)) return "🍺";
    if (/vinho/.test(n)) return "🍷";
    if (/sobremesa|doce|sorvete/.test(n)) return "🍰";
    if (/almoç|marmita|prato|executivo/.test(n)) return "🍱";
    if (/salada/.test(n)) return "🥗";
    if (/massa|macarr|espag/.test(n)) return "🍝";
    if (/sushi|japon|temaki/.test(n)) return "🍣";
    if (/frango|galinha/.test(n)) return "🍗";
    if (/carne|churras|picanha/.test(n)) return "🥩";
    if (/peixe|salm/.test(n)) return "🐟";
    if (/café|cafe|capuc/.test(n)) return "☕";
    if (/porç|petisco|entrada/.test(n)) return "🍟";
    if (/açaí|acai/.test(n)) return "🍧";
    if (/pão|padaria|tapioca/.test(n)) return "🥖";
    if (/combo|promo/.test(n)) return "🎁";
    return fallback || "🍽️";
  };

  const filtered = useMemo(() => {
    if (!selectedCategory && !search) return [];
    if (showPizzas) {
      if (!selectedPizzaSize) return [];
      return pizzaProducts
        .filter((p) => {
          const price = getPizzaPrice(p.id, selectedPizzaSize);
          if (price <= 0) return false;
          const matchCategory =
            !selectedCategory ||
            (selectedCategory === "Pizza" && !pizzaSubcat) ||
            (selectedCategory === "Pizza" && pizzaSubcat && p.category_name === pizzaSubcat) ||
            p.category_name === selectedCategory;
          if (!matchCategory) return false;
          if (search) return p.name.toLowerCase().includes(search.toLowerCase());
          return true;
        })
        .map((p) => ({
          ...p,
          price: getPizzaPrice(p.id, selectedPizzaSize),
        }));
    }
    return products.filter((p) => {
      const matchCategory = !selectedCategory || p.category_name === selectedCategory;
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [products, pizzaProducts, priceMap, search, selectedCategory, showPizzas, selectedPizzaSize, pizzaSubcat]);

  const currentSize = pizzaSizes.find((s) => s.id === selectedPizzaSize);
  const canHalfHalf = currentSize && currentSize.max_flavors >= 2;

  const addPizzaToCart = (id: string, name: string, price: number, emoji: string | null, sizeName: string, secondName?: string, borda?: CategoryAddon | null) => {
    const bordaSuffix = borda ? ` + ${borda.name}` : "";
    const displayName = secondName
      ? `½ ${name} + ½ ${secondName} (${sizeName})${bordaSuffix}`
      : `${name} (${sizeName})${bordaSuffix}`;
    const key = secondName
      ? `${id}__${secondName}__${sizeName}__${borda?.id || "no-borda"}`
      : `${id}__${sizeName}__${borda?.id || "no-borda"}`;

    const finalPrice = price + (borda?.price || 0);

    const pdvProduct: PDVProduct = {
      id,
      name: displayName,
      price: finalPrice,
      emoji: emoji || "🍕",
      image_url: null,
      category_name: "Pizza",
    };

    setCart((prev) => {
      const exists = prev.find((i) => i.itemKey === key);
      if (exists) return prev.map((i) => (i.itemKey === key ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { product: pdvProduct, qty: 1, sizeName, itemKey: key }];
    });
  };

  const confirmHalfHalf = () => {
    if (!halfHalf || !currentSize || !selectedPizzaSize) return;
    const { firstFlavor, secondFlavor, selectedBorda } = halfHalf;

    if (secondFlavor) {
      const finalPrice = Math.max(firstFlavor.price, secondFlavor.price);
      addPizzaToCart(firstFlavor.id, firstFlavor.name, finalPrice, firstFlavor.emoji, currentSize.name, secondFlavor.name, selectedBorda);
    } else {
      addPizzaToCart(firstFlavor.id, firstFlavor.name, firstFlavor.price, firstFlavor.emoji, currentSize.name, undefined, selectedBorda);
    }
    setHalfHalf(null);
  };

  const handlePizzaClick = (p: PizzaProduct & { price: number }) => {
    if (!selectedPizzaSize || !currentSize) return;
    if (halfHalf && !halfHalf.secondFlavor) {
      if (p.id === halfHalf.firstFlavor.id) return;
      const secondPrice = getPizzaPrice(p.id, selectedPizzaSize);
      setHalfHalf({ ...halfHalf, secondFlavor: { ...p, price: secondPrice } });
      return;
    }
    const availableBordas = bordas.filter((b) => p.category_id && b.category_id === p.category_id);
    if (canHalfHalf && pizzaProducts.length > 1) {
      setHalfHalf({ firstFlavor: p, secondFlavor: null, selectedBorda: null });
      return;
    }
    if (availableBordas.length > 0) {
      setHalfHalf({ firstFlavor: p, secondFlavor: null, selectedBorda: null });
      return;
    }
    addPizzaToCart(p.id, p.name, p.price, p.emoji, currentSize.name);
  };

  const addToCart = (product: { id: string; name: string; price: number; emoji: string | null; image_url: string | null, is_lunch?: boolean, print_role?: string }) => {
    if (product.is_lunch) {
      setSelectedLunch({
        id: product.id,
        name: product.name,
        price: product.price,
        emoji: product.emoji || "🍱",
        image_url: null,
        category_name: "Almoço"
      });
      return;
    }
    const key = product.id;
    const pdvProduct: PDVProduct = {
      id: product.id,
      name: product.name,
      price: product.price,
      emoji: product.emoji || "🍽️",
      image_url: product.image_url,
      category_name: "",
      print_role: product.print_role,
    };
    setCart((prev) => {
      const exists = prev.find((i) => i.itemKey === key);
      if (exists) return prev.map((i) => (i.itemKey === key ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { product: pdvProduct, qty: 1, itemKey: key }];
    });
  };

  const updateQty = (itemKey: string, delta: number) => {
    setCart((prev) =>
      prev.map((i) => (i.itemKey === itemKey ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0)
    );
  };

  const removeFromCart = (itemKey: string) => {
    setCart((prev) => prev.filter((i) => i.itemKey !== itemKey));
  };

  const isDelivery = origin === "delivery";
  const subtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.product.price * i.qty, 0),
    [cart]
  );
  const itemsCount = useMemo(
    () => cart.reduce((s, i) => s + i.qty, 0),
    [cart]
  );
  const total = useMemo(
    () => subtotal + (isDelivery ? deliveryFee : 0),
    [subtotal, isDelivery, deliveryFee]
  );

  const finalizeSale = async () => {
    if (!store) return;
    if (cart.length === 0) {
      toast({ title: "Carrinho vazio", description: "Adicione produtos para finalizar a venda", variant: "destructive" });
      return;
    }
    if (!customer.trim()) {
      toast({ title: "Cliente obrigatório", description: "Informe o nome do cliente", variant: "destructive" });
      return;
    }
    if (isDelivery && !address.trim()) {
      toast({ title: "Endereço obrigatório", description: "Informe o endereço para entrega", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    const items = cart.map((i) => ({
      product_id: i.product.id,
      name: i.product.name,
      price: i.product.price,
      qty: i.qty,
      emoji: i.product.emoji,
      print_role: i.product.print_role || 'kitchen',
    }));

    const { orderNumber, error: counterError } = await getNextStoreOrderNumber(store.id);
    if (counterError || !orderNumber) {
      toast({ title: "Erro ao numerar pedido", description: counterError || "Não foi possível calcular o número do pedido.", variant: "destructive" });
      setSubmitting(false);
      return;
    }

    const { error } = await supabase.from("store_orders").insert({
      store_id: store.id,
      order_number: orderNumber,
      customer_name: customer.trim(),
      customer_phone: phone.trim() || null,
      customer_address: isDelivery ? address.trim() || null : null,
      items,
      origin: isDelivery ? "delivery" : origin,
      payment_method: paymentMethod,
      subtotal,
      delivery_fee: isDelivery ? deliveryFee : 0,
      discount: 0,
      total,
      notes: notes.trim() || null,
      status: "novo",
    });

    if (error) {
      toast({ title: "Erro ao registrar venda", description: error.message, variant: "destructive" });
      setSubmitting(false);
      return;
    }

    setOrderCompleted(true);
    toast({ title: "✅ Venda finalizada!", description: `Pedido de ${customer} - R$ ${total.toFixed(2)}` });

    try {
      const entry: PDVHistoryEntry = {
        id: crypto.randomUUID(),
        customer: customer.trim(),
        total,
        payment: paymentMethod,
        origin: isDelivery ? "delivery" : origin,
        itemsCount: cart.reduce((s, i) => s + i.qty, 0),
        time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
        items: cart.map((i) => ({ name: i.product.name, qty: i.qty, price: i.product.price })),
      };
      const next = [entry, ...history].slice(0, 100);
      setHistory(next);
      if (historyKey) localStorage.setItem(historyKey, JSON.stringify(next));
    } catch {}

    setTimeout(() => {
      setCart([]);
      setCustomer("");
      setPhone("");
      setAddress("");
      setDeliveryFee(0);
      setSelectedZoneId(null);
      setNotes("");
      setPaymentMethod("dinheiro");
      setOrigin("pdv");
      setOrderCompleted(false);
      setSubmitting(false);
    }, 1500);
  };

  finalizeSaleRef.current = finalizeSale;

  return (
    <div className="flex flex-col h-[calc(100vh-110px)] -m-6 bg-muted/30">
      <div className="flex items-center justify-between px-6 py-3 bg-card border-b shrink-0">
        <div className="flex items-center gap-5">
          <h1 className="font-display text-xl font-semibold text-foreground tracking-tight">PDV</h1>
          <div className="flex items-center bg-muted p-0.5 rounded-lg">
            <button
              onClick={() => setActiveTab("venda")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === "venda" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" /> Venda
            </button>
            <button
              onClick={() => setActiveTab("historico")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === "historico" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <History className="h-3.5 w-3.5" /> Histórico
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Buscar produtos (F3)"
              className="pl-9 w-72 h-9 bg-muted border-none rounded-lg focus-visible:ring-1 focus-visible:ring-ring"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button variant="ghost" size="icon" onClick={toggleFullscreen} className="rounded-lg h-9 w-9 text-muted-foreground hover:text-foreground">
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {activeTab === "venda" ? (
          <>
            <div className="flex-1 flex flex-col overflow-hidden px-6 py-4 space-y-4">
              {selectedCategory && (
                <div className="flex items-center gap-3 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => {
                      if (selectedCategory === "Pizza" && pizzaSubcat) {
                        setPizzaSubcat(null);
                      } else {
                        setSelectedCategory(null);
                        setShowPizzas(false);
                        setHalfHalf(null);
                        setPizzaSubcat(null);
                      }
                    }}
                  >
                    ← Categorias
                  </Button>
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <span className="text-xl">{getCategoryEmoji(selectedCategory, categoriesList.find(c => c.name === selectedCategory)?.emoji)}</span>
                    {selectedCategory}{pizzaSubcat ? ` › ${pizzaSubcat}` : ""}
                  </div>
                </div>
              )}

              {showPizzas && pizzaSizes.length > 0 && (
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide animate-in slide-in-from-left-2 duration-200">
                  <div className="flex items-center gap-1.5 mr-2 py-1 px-3 bg-primary/10 rounded-full">
                    <Pizza className="h-3.5 w-3.5 text-primary" />
                    <span className="text-[10px] font-bold uppercase text-primary">Tamanho</span>
                  </div>
                  {pizzaSizes.map((size) => (
                    <Button
                      key={size.id}
                      variant={selectedPizzaSize === size.id ? "default" : "outline"}
                      size="sm"
                      className="shrink-0 rounded-full h-7 text-xs"
                      onClick={() => { setSelectedPizzaSize(size.id); setHalfHalf(null); }}
                    >
                      {size.name}
                      {size.max_flavors >= 2 && <span className="ml-1 text-[10px] opacity-70">½+½</span>}
                    </Button>
                  ))}
                </div>
              )}

              {halfHalf && (
                <div className="rounded-xl border-2 border-primary bg-primary/5 p-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                      <Pizza className="h-4 w-4 text-primary" /> Montando Pizza {currentSize?.name}
                    </h3>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setHalfHalf(null)}><X className="h-4 w-4" /></Button>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 rounded-lg border bg-card p-2.5 text-center">
                      <span className="text-lg">{halfHalf.firstFlavor.emoji || "🍕"}</span>
                      <p className="text-xs font-medium truncate mt-1">{halfHalf.firstFlavor.name}</p>
                      <p className="text-[10px] text-muted-foreground">R$ {halfHalf.firstFlavor.price.toFixed(2)}</p>
                    </div>
                    {canHalfHalf && (
                      <>
                        <span className="text-lg font-bold text-primary">+</span>
                        <div className={`flex-1 rounded-lg border p-2.5 text-center ${halfHalf.secondFlavor ? "bg-card" : "bg-muted/50 border-dashed"}`}>
                          {halfHalf.secondFlavor ? (
                            <>
                              <span className="text-lg">{halfHalf.secondFlavor.emoji || "🍕"}</span>
                              <p className="text-xs font-medium truncate mt-1">{halfHalf.secondFlavor.name}</p>
                              <p className="text-[10px] text-muted-foreground">R$ {halfHalf.secondFlavor.price.toFixed(2)}</p>
                            </>
                          ) : (
                            <>
                              <span className="text-lg">❓</span>
                              <p className="text-xs text-muted-foreground mt-1">Escolha o 2º sabor</p>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                  {(() => {
                    const catId = halfHalf.firstFlavor.category_id;
                    const availBordas = bordas.filter((b) => b.category_id === catId);
                    if (availBordas.length === 0) return null;
                    return (
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-muted-foreground">🧀 Borda Recheada</label>
                        <div className="flex flex-wrap gap-1.5">
                          <Button variant={!halfHalf.selectedBorda ? "default" : "outline"} size="sm" className="rounded-full text-xs h-7" onClick={() => setHalfHalf({ ...halfHalf, selectedBorda: null })}>Sem borda</Button>
                          {availBordas.map((b) => (
                            <Button key={b.id} variant={halfHalf.selectedBorda?.id === b.id ? "default" : "outline"} size="sm" className="rounded-full text-xs h-7" onClick={() => setHalfHalf({ ...halfHalf, selectedBorda: b })}>
                              {b.name} {b.price > 0 && `+R$${b.price.toFixed(2)}`}
                            </Button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => { if (currentSize) addPizzaToCart(halfHalf.firstFlavor.id, halfHalf.firstFlavor.name, halfHalf.firstFlavor.price, halfHalf.firstFlavor.emoji, currentSize.name, undefined, halfHalf.selectedBorda); setHalfHalf(null); }}>Inteira (1 sabor)</Button>
                    {canHalfHalf && <Button size="sm" className="flex-1" disabled={!halfHalf.secondFlavor} onClick={confirmHalfHalf}><Check className="mr-1.5 h-3.5 w-3.5" /> Meio a Meio</Button>}
                  </div>
                </div>
              )}

              {selectedLunch && store && (
                <LunchSelectionPanel
                  storeId={store.id}
                  product={selectedLunch as any}
                  onClose={() => setSelectedLunch(null)}
                  onConfirm={(finalProduct) => {
                    const key = `lunch_${finalProduct.id}_${Date.now()}`;
                    setCart(prev => [...prev, { product: { ...finalProduct, category_name: "Almoço" }, qty: 1, itemKey: key }]);
                    setSelectedLunch(null);
                  }}
                />
              )}

              <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
                {loadingProducts ? (
                  <div className="flex items-center justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>
                ) : !selectedCategory && !search ? (
                  <div className={`grid gap-3 ${isFullscreen ? "grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6" : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4"}`}>
                    {displayCategories.map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => {
                          setSelectedCategory(cat.name);
                          setHalfHalf(null);
                          setShowPizzas(cat.kind === "pizza");
                          setPizzaSubcat(null);
                        }}
                        className="group aspect-square rounded-2xl border border-border bg-gradient-to-br from-card to-muted hover:border-primary/50 hover:shadow-md transition-all flex flex-col items-center justify-center gap-2 p-3"
                      >
                        <span className="text-5xl drop-shadow-sm group-hover:scale-110 transition-transform">
                          {getCategoryEmoji(cat.name, cat.emoji)}
                        </span>
                        <span className="text-sm font-semibold text-center text-foreground line-clamp-2">
                          {cat.name}
                        </span>
                      </button>
                    ))}
                    {displayCategories.length === 0 && (
                      <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
                        <PackageOpen className="h-12 w-12 text-muted-foreground/30" />
                        <p className="mt-4 text-lg font-medium text-muted-foreground">Nenhuma categoria cadastrada</p>
                      </div>
                    )}
                  </div>
                ) : selectedCategory === "Pizza" && !pizzaSubcat && !search && categoriesList.filter(c => c.allow_half).length > 1 ? (
                  <div className={`grid gap-3 ${isFullscreen ? "grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6" : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4"}`}>
                    {categoriesList.filter(c => c.allow_half).map((sub) => (
                      <button
                        key={sub.id}
                        onClick={() => setPizzaSubcat(sub.name)}
                        className="group aspect-square rounded-2xl border border-border bg-gradient-to-br from-card to-muted hover:border-primary/50 hover:shadow-md transition-all flex flex-col items-center justify-center gap-2 p-3"
                      >
                        <span className="text-5xl drop-shadow-sm group-hover:scale-110 transition-transform">
                          {getCategoryEmoji(sub.name, sub.emoji)}
                        </span>
                        <span className="text-sm font-semibold text-center text-foreground line-clamp-2">
                          {sub.name}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <PackageOpen className="h-12 w-12 text-muted-foreground/30" />
                    <p className="mt-4 text-lg font-medium text-muted-foreground">{showPizzas ? "Nenhum sabor disponível neste tamanho" : products.length === 0 ? "Nenhum produto cadastrado" : "Nenhum produto encontrado"}</p>
                  </div>
                ) : (
                  <div className={`grid gap-2 ${isFullscreen ? "grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
                    {filtered.map((p: any) => {
                      const isSelected = halfHalf?.firstFlavor.id === p.id || halfHalf?.secondFlavor?.id === p.id;
                      return (
                        <Card key={showPizzas ? `${p.id}__${selectedPizzaSize}` : p.id} className={`relative cursor-pointer transition-all active:scale-[0.98] bg-card ${isSelected ? "border-primary ring-1 ring-primary/30" : "hover:border-primary/40 hover:shadow-sm"}`} onClick={() => showPizzas ? handlePizzaClick(p) : addToCart(p)}>
                          <CardContent className="p-3 flex items-center gap-3">
                            {p.image_url ? <img src={p.image_url} alt={p.name} className="h-12 w-12 rounded-lg object-cover shrink-0" /> : <span className="text-2xl shrink-0">{p.emoji || "🍕"}</span>}
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium truncate">{p.name}</div>
                              <div className="font-display text-sm font-bold text-primary">R$ {p.price.toFixed(2)}</div>
                            </div>
                            {isSelected ? <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary shrink-0"><Check className="h-3.5 w-3.5 text-primary-foreground" /></div> : <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="w-[400px] border-l bg-card flex flex-col overflow-hidden shrink-0">
              <div className="px-5 pt-4 pb-3 border-b flex items-center justify-between">
                <h3 className="font-display text-base font-semibold flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4" /> Pedido atual
                </h3>
                <Badge variant="secondary">{cart.reduce((s, i) => s + i.qty, 0)} itens</Badge>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
                {cart.length === 0 ? (
                  <div className="flex flex-col items-center justify-center text-center space-y-2 py-8">
                    <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center">
                      <ShoppingBag className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground max-w-[240px]">Clique nos produtos à esquerda para iniciar o pedido.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {cart.map((item) => (
                      <div key={item.itemKey} className="flex items-center gap-2 rounded-lg border p-2">
                        <ProductEmoji emoji={item.product.emoji} className="text-lg" imgClassName="h-6 w-6 object-contain" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{item.product.name}</div>
                          <div className="text-xs text-muted-foreground">R$ {item.product.price.toFixed(2)} × {item.qty} = R$ {(item.product.price * item.qty).toFixed(2)}</div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(item.itemKey, -1)}><Minus className="h-3 w-3" /></Button>
                          <span className="w-6 text-center text-sm font-medium">{item.qty}</span>
                          <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(item.itemKey, 1)}><Plus className="h-3 w-3" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeFromCart(item.itemKey)}><Trash2 className="h-3 w-3" /></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-3 border-t pt-4">
                  <div className="grid grid-cols-2 gap-2">
                    <div><label className="text-xs font-medium text-muted-foreground">Cliente *</label><div className="relative"><User className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" /><Input placeholder="Nome" className="pl-8 h-9 text-sm" value={customer} onChange={(e) => setCustomer(e.target.value)} /></div></div>
                    <div><label className="text-xs font-medium text-muted-foreground">Telefone</label><div className="relative"><Phone className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" /><Input placeholder="(00) 00000-0000" className="pl-8 h-9 text-sm" value={phone} onChange={(e) => setPhone(e.target.value)} /></div></div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div><label className="text-xs font-medium text-muted-foreground">Pagamento</label><Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}><SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger><SelectContent>{PAYMENT_OPTIONS.map((pm) => (<SelectItem key={pm.id} value={pm.id}>{pm.icon} {pm.name}</SelectItem>))}</SelectContent></Select></div>
                    <div><label className="text-xs font-medium text-muted-foreground">Origem</label><Select value={origin} onValueChange={(v) => setOrigin(v as OrderOrigin)}><SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pdv">Balcão</SelectItem><SelectItem value="delivery">🛵 Entrega</SelectItem><SelectItem value="telefone">Telefone</SelectItem><SelectItem value="whatsapp">WhatsApp</SelectItem></SelectContent></Select></div>
                  </div>
                  {isDelivery && (
                    <div className="space-y-2 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-3">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-primary"><Truck className="h-3.5 w-3.5" /> Dados da Entrega</div>
                      {deliveryZones.length > 0 && (
                        <div><label className="text-xs font-medium text-muted-foreground">Zona / Bairro</label><Select value={selectedZoneId || "manual"} onValueChange={(v) => { if (v === "manual") { setSelectedZoneId(null); setDeliveryFee(0); } else { setSelectedZoneId(v); const zone = deliveryZones.find((z) => z.id === v); if (zone) setDeliveryFee(zone.fee); } }}><SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Selecione a zona" /></SelectTrigger><SelectContent>{deliveryZones.map((z) => (<SelectItem key={z.id} value={z.id}>{z.name} — R$ {z.fee.toFixed(2)}{z.estimated_time ? ` (${z.estimated_time})` : ""}</SelectItem>))} <SelectItem value="manual">✏️ Informar manualmente</SelectItem></SelectContent></Select></div>
                      )}
                      <div><label className="text-xs font-medium text-muted-foreground">Endereço *</label><div className="relative"><MapPin className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" /><Input placeholder="Rua, número, bairro..." className="pl-8 h-9 text-sm" value={address} onChange={(e) => setAddress(e.target.value)} /></div></div>
                      <div><label className="text-xs font-medium text-muted-foreground">Taxa de Entrega (R$)</label><Input type="number" min="0" step="0.5" placeholder="0.00" className="h-9 text-sm" value={deliveryFee || ""} onChange={(e) => { setDeliveryFee(Number(e.target.value) || 0); setSelectedZoneId(null); }} /></div>
                    </div>
                  )}
                  <div><label className="text-xs font-medium text-muted-foreground">Observações</label><Textarea placeholder="Sem cebola, bem passado..." className="text-sm h-16 resize-none" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
                  <div className="border-t pt-3 space-y-1.5">
                    <div className="flex justify-between text-sm"><span className="text-muted-foreground">Subtotal</span><span>R$ {subtotal.toFixed(2)}</span></div>
                    {isDelivery && deliveryFee > 0 && (<div className="flex justify-between text-sm"><span className="text-muted-foreground">Taxa de entrega</span><span>R$ {deliveryFee.toFixed(2)}</span></div>)}
                    <div className="flex justify-between text-lg font-bold font-display"><span>Total</span><span className="text-primary">R$ {total.toFixed(2)}</span></div>
                  </div>
                  <Button className="w-full h-12 text-base font-display font-bold" size="lg" onClick={finalizeSale} disabled={orderCompleted || submitting || cart.length === 0}>{orderCompleted ? <><Check className="mr-2 h-5 w-5" /> Venda Registrada!</> : submitting ? "Registrando..." : <>Finalizar Venda • R$ {total.toFixed(2)}</>}</Button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-display font-bold text-foreground">Histórico de hoje</h3>
                <p className="text-xs text-muted-foreground">Últimas vendas registradas no PDV — limpa automaticamente à meia-noite.</p>
              </div>
              <span className="text-xs text-muted-foreground">{history.length} venda{history.length === 1 ? "" : "s"}</span>
            </div>
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
                <div className="h-14 w-14 bg-muted rounded-full flex items-center justify-center"><History className="h-7 w-7 text-muted-foreground" /></div>
                <p className="text-sm text-muted-foreground max-w-xs">Nenhuma venda registrada hoje neste terminal.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {history.map((h) => (
                  <div key={h.id} className="border border-border rounded-lg p-3 bg-card hover:bg-accent/30 transition">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">{h.customer}</div>
                        <div className="text-xs text-muted-foreground">{h.time} • {h.itemsCount} ite{h.itemsCount === 1 ? "m" : "ns"} • {h.payment} • {h.origin}</div>
                      </div>
                      <div className="text-sm font-bold text-primary whitespace-nowrap">R$ {h.total.toFixed(2)}</div>
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground line-clamp-2">
                      {h.items.map((i) => `${i.qty}× ${i.name}`).join(" • ")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
