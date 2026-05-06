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

interface PDVProduct {
  id: string;
  name: string;
  price: number;
  emoji: string;
  image_url: string | null;
  category_name: string;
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

// Half-and-half selection state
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
  const [selectedCategory, setSelectedCategory] = useState("Todos");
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

  // Half-and-half state
  const [halfHalf, setHalfHalf] = useState<HalfHalfState | null>(null);

  const { setOpen: setSidebarOpen } = useSidebar();
  const sidebarWasOpen = useRef(true);
  const finalizeSaleRef = useRef<() => void>(() => {});

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      // Save sidebar state and collapse it
      sidebarWasOpen.current = true;
      setSidebarOpen(false);
      // Hide the admin header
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
         .eq("is_active", true)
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
        .select("id, name, price, emoji, image_url, category_id")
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

      // Fetch delivery zones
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
  }, [store]);

  // Price map for quick lookups
  const priceMap = useMemo(() => {
    const map = new Map<string, number>();
    pizzaPrices.forEach((p) => map.set(`${p.product_id}__${p.size_id}`, p.price));
    return map;
  }, [pizzaPrices]);

  const getPizzaPrice = (productId: string, sizeId: string) => priceMap.get(`${productId}__${sizeId}`) || 0;

  const categories = useMemo(() => {
    return ["Todos", ...categoriesList.map(c => c.name)];
  }, [categoriesList]);

  const filtered = useMemo(() => {
    if (showPizzas) {
      if (!selectedPizzaSize) return [];
      return pizzaProducts
        .filter((p) => {
          const price = getPizzaPrice(p.id, selectedPizzaSize);
          if (price <= 0) return false;
          const matchCategory = selectedCategory === "Todos" || p.category_name === selectedCategory;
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
      const matchCategory = selectedCategory === "Todos" || p.category_name === selectedCategory;
      const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [products, pizzaProducts, priceMap, search, selectedCategory, showPizzas, selectedPizzaSize]);

  const currentSize = pizzaSizes.find((s) => s.id === selectedPizzaSize);
  const canHalfHalf = currentSize && currentSize.max_flavors >= 2;

  const handlePizzaClick = (p: PizzaProduct & { price: number }) => {
    if (!selectedPizzaSize || !currentSize) return;

    // If half-half is active and we're picking the second flavor
    if (halfHalf && !halfHalf.secondFlavor) {
      if (p.id === halfHalf.firstFlavor.id) return; // can't pick same
      const secondPrice = getPizzaPrice(p.id, selectedPizzaSize);
      setHalfHalf({ ...halfHalf, secondFlavor: { ...p, price: secondPrice } });
      return;
    }

    // Always start selection panel so user can pick borda
    const availableBordas = bordas.filter((b) => p.category_id && b.category_id === p.category_id);
    if (canHalfHalf && pizzaProducts.length > 1) {
      // half-half mode
      setHalfHalf({ firstFlavor: p, secondFlavor: null, selectedBorda: null });
      return;
    }

    // Single flavor - if bordas available, show panel; otherwise add directly
    if (availableBordas.length > 0) {
      setHalfHalf({ firstFlavor: p, secondFlavor: null, selectedBorda: null });
      return;
    }

    addPizzaToCart(p.id, p.name, p.price, p.emoji, currentSize.name);
  };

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
      // Price = highest of the two
      const finalPrice = Math.max(firstFlavor.price, secondFlavor.price);
      addPizzaToCart(
        firstFlavor.id,
        firstFlavor.name,
        finalPrice,
        firstFlavor.emoji,
        currentSize.name,
        secondFlavor.name,
        selectedBorda
      );
    } else {
      // Single flavor
      addPizzaToCart(firstFlavor.id, firstFlavor.name, firstFlavor.price, firstFlavor.emoji, currentSize.name, undefined, selectedBorda);
    }
    setHalfHalf(null);
  };

   const addToCart = (product: { id: string; name: string; price: number; emoji: string | null; image_url: string | null, is_lunch?: boolean }) => {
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
  const subtotal = cart.reduce((sum, i) => sum + i.product.price * i.qty, 0);
  const total = subtotal + (isDelivery ? deliveryFee : 0);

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
    }));

    const { error } = await supabase.from("store_orders").insert({
      store_id: store.id,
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
     <div className="flex flex-col h-[calc(100vh-110px)] -m-6 bg-slate-50/50">
       {/* Top Navigation Bar */}
       <div className="flex items-center justify-between px-6 py-4 bg-white border-b shadow-sm shrink-0">
         <div className="flex items-center gap-6">
           <div className="flex flex-col">
             <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">PDV Digital</h1>
             <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
               <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
               Sistema Operante
             </div>
           </div>
 
           <div className="flex items-center bg-slate-100 p-1 rounded-xl">
             <button
               onClick={() => setActiveTab("venda")}
               className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                 activeTab === "venda"
                   ? "bg-white text-primary shadow-sm"
                   : "text-slate-500 hover:text-slate-700"
               }`}
             >
               <ShoppingBag className="h-4 w-4" />
               Venda
             </button>
             <button
               onClick={() => setActiveTab("historico")}
               className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                 activeTab === "historico"
                   ? "bg-white text-primary shadow-sm"
                   : "text-slate-500 hover:text-slate-700"
               }`}
             >
               <History className="h-4 w-4" />
               Últimos Pedidos
             </button>
           </div>
         </div>
 
         <div className="flex items-center gap-3">
           <div className="relative group">
             <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
               <Search className="h-4 w-4 text-slate-400 group-focus-within:text-primary transition-colors" />
             </div>
             <Input
               placeholder="Buscar produtos (F3)..."
               className="pl-10 w-64 h-10 bg-slate-100 border-none rounded-xl focus-visible:ring-2 focus-visible:ring-primary/20 transition-all"
               value={search}
               onChange={(e) => setSearch(e.target.value)}
             />
           </div>
 
           <Button variant="outline" size="icon" onClick={toggleFullscreen} className="rounded-xl h-10 w-10 border-slate-200">
             {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
           </Button>
         </div>
       </div>
 
       <div className="flex flex-1 overflow-hidden">
         {activeTab === "venda" ? (
           <>
             {/* Left Column: Products */}
             <div className="flex-1 flex flex-col overflow-hidden px-6 py-4 space-y-4">
               {/* Categories Horizontal Scroll */}
               <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide shrink-0">
                 <Button
                   variant={selectedCategory === "Todos" ? "default" : "outline"}
                   className={`shrink-0 rounded-xl h-12 px-6 gap-2 border-none shadow-sm font-bold transition-all ${
                     selectedCategory === "Todos" ? "bg-primary text-white scale-105" : "bg-white text-slate-600 hover:bg-slate-50"
                   }`}
                   onClick={() => {
                     setSelectedCategory("Todos");
                     setHalfHalf(null);
                     setShowPizzas(false);
                   }}
                 >
                   <Utensils className="h-4 w-4" />
                   Todos
                 </Button>
                 {categoriesList.map((cat) => (
                   <Button
                     key={cat.id}
                     variant={selectedCategory === cat.name ? "default" : "outline"}
                     className={`shrink-0 rounded-xl h-12 px-6 gap-2 border-none shadow-sm font-bold transition-all ${
                       selectedCategory === cat.name ? "bg-primary text-white scale-105" : "bg-white text-slate-600 hover:bg-slate-50"
                     }`}
                     onClick={() => {
                       setSelectedCategory(cat.name);
                       setHalfHalf(null);
                       if (cat.allow_half) {
                         setShowPizzas(true);
                       } else {
                         setShowPizzas(false);
                       }
                     }}
                   >
                     <span className="text-xl">{cat.emoji || "🍽️"}</span>
                     {cat.name}
                   </Button>
                 ))}
               </div>
 
               {/* Sub-actions like pizza sizes */}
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
 
               {/* Half-and-half selection panel */}
               {halfHalf && (
                 <div className="rounded-xl border-2 border-primary bg-primary/5 p-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                   <div className="flex items-center justify-between">
                     <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                       <Pizza className="h-4 w-4 text-primary" />
                       Montando Pizza {currentSize?.name}
                     </h3>
                     <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setHalfHalf(null)}>
                       <X className="h-4 w-4" />
                     </Button>
                   </div>
 
                   {/* Selected flavors display */}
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

              {/* Borda selection */}
              {(() => {
                const catId = halfHalf.firstFlavor.category_id;
                const availBordas = bordas.filter((b) => b.category_id === catId);
                if (availBordas.length === 0) return null;
                return (
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">🧀 Borda Recheada</label>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        variant={!halfHalf.selectedBorda ? "default" : "outline"}
                        size="sm"
                        className="rounded-full text-xs h-7"
                        onClick={() => setHalfHalf({ ...halfHalf, selectedBorda: null })}
                      >
                        Sem borda
                      </Button>
                      {availBordas.map((b) => (
                        <Button
                          key={b.id}
                          variant={halfHalf.selectedBorda?.id === b.id ? "default" : "outline"}
                          size="sm"
                          className="rounded-full text-xs h-7"
                          onClick={() => setHalfHalf({ ...halfHalf, selectedBorda: b })}
                        >
                          {b.name} {b.price > 0 && `+R$${b.price.toFixed(2)}`}
                        </Button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Price info */}
              {halfHalf.secondFlavor && (
                <div className="flex items-center justify-between text-sm rounded-lg bg-card border p-2.5">
                  <span className="text-muted-foreground">Preço (sabor mais caro{halfHalf.selectedBorda ? " + borda" : ""}):</span>
                  <span className="font-bold text-primary">
                    R$ {(Math.max(halfHalf.firstFlavor.price, halfHalf.secondFlavor.price) + (halfHalf.selectedBorda?.price || 0)).toFixed(2)}
                  </span>
             </div>
           )}

           {/* Lunch Selection Panel */}
           {selectedLunch && store && (
             <LunchSelectionPanel
               storeId={store.id}
               product={selectedLunch as any}
               onClose={() => setSelectedLunch(null)}
               onConfirm={(finalProduct) => {
                 const key = `lunch_${finalProduct.id}_${Date.now()}`;
                 setCart(prev => [...prev, { 
                   product: { ...finalProduct, category_name: "Almoço" }, 
                   qty: 1, 
                   itemKey: key 
                 }]);
                 setSelectedLunch(null);
               }}
             />
           )}

              {/* Action buttons */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    if (currentSize) {
                      addPizzaToCart(
                        halfHalf.firstFlavor.id,
                        halfHalf.firstFlavor.name,
                        halfHalf.firstFlavor.price,
                        halfHalf.firstFlavor.emoji,
                        currentSize.name,
                        undefined,
                        halfHalf.selectedBorda
                      );
                    }
                    setHalfHalf(null);
                  }}
                >
                  Inteira (1 sabor)
                </Button>
                {canHalfHalf && (
                  <Button
                    size="sm"
                    className="flex-1"
                    disabled={!halfHalf.secondFlavor}
                    onClick={confirmHalfHalf}
                  >
                    <Check className="mr-1.5 h-3.5 w-3.5" />
                    Meio a Meio
                  </Button>
                )}
              </div>

              {/* Second flavor hint */}
              {canHalfHalf && !halfHalf.secondFlavor && (
                <p className="text-xs text-muted-foreground text-center">
                  👇 Clique em outro sabor abaixo para completar a pizza meio a meio
                </p>
              )}
            </div>
          )}

          {loadingProducts ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <PackageOpen className="h-12 w-12 text-muted-foreground/30" />
              <p className="mt-4 text-lg font-medium text-muted-foreground">
                {showPizzas ? "Nenhum sabor disponível neste tamanho" : products.length === 0 ? "Nenhum produto cadastrado" : "Nenhum produto encontrado"}
              </p>
            </div>
          ) : (
            <div className={`grid gap-2 ${isFullscreen ? "grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
              {filtered.map((p: any) => {
                const isFirstFlavor = halfHalf?.firstFlavor.id === p.id;
                const isSecondFlavor = halfHalf?.secondFlavor?.id === p.id;
                const isSelected = isFirstFlavor || isSecondFlavor;

                return (
                  <Card
                    key={showPizzas ? `${p.id}__${selectedPizzaSize}` : p.id}
                    className={`relative cursor-pointer transition-all active:scale-[0.98] ${
                      isSelected
                        ? "border-primary bg-primary/5 shadow-md"
                        : "hover:shadow-md hover:border-primary/30"
                    } ${isFirstFlavor && halfHalf && !halfHalf.secondFlavor ? "opacity-50 cursor-not-allowed" : ""}`}
                    onClick={() => {
                      if (showPizzas) {
                        handlePizzaClick(p);
                      } else {
                        addToCart(p);
                      }
                    }}
                  >
                    {isFullscreen ? (
                      <CardContent className="p-2 flex flex-col items-center gap-1 text-center">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="h-20 w-20 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-muted">
                            <span className="text-4xl">{p.emoji || "🍕"}</span>
                          </div>
                        )}
                        <div className="text-xs font-medium truncate w-full mt-1">{p.name}</div>
                        <div className="font-display text-xs font-bold text-primary">R$ {p.price.toFixed(2)}</div>
                        {isSelected && (
                          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary absolute top-1 right-1">
                            <Check className="h-3 w-3 text-primary-foreground" />
                          </div>
                        )}
                      </CardContent>
                    ) : (
                      <CardContent className="p-3 flex items-center gap-3">
                        {p.image_url ? (
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="h-12 w-12 rounded-lg object-cover shrink-0"
                          />
                        ) : (
                          <span className="text-2xl shrink-0">{p.emoji || "🍕"}</span>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{p.name}</div>
                          <div className="font-display text-sm font-bold text-primary">R$ {p.price.toFixed(2)}</div>
                        </div>
                        {isSelected ? (
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary shrink-0">
                            <Check className="h-3.5 w-3.5 text-primary-foreground" />
                          </div>
                        ) : (
                          <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                      </CardContent>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>

         {/* Sidebar: Cart & Customer Info */}
         <div className="w-[400px] border-l bg-white flex flex-col overflow-hidden shrink-0">
           <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="font-display flex items-center gap-2 text-lg">
                <ShoppingBag className="h-5 w-5" /> Venda Atual
                {cart.length > 0 && (
                  <Badge variant="secondary" className="ml-auto">{cart.reduce((s, i) => s + i.qty, 0)} itens</Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {cart.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">Clique em um produto para adicionar</p>
              ) : (
                <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <div key={item.itemKey} className="flex items-center gap-2 rounded-lg border p-2">
                      <span className="text-lg">{item.product.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{item.product.name}</div>
                        <div className="text-xs text-muted-foreground">
                          R$ {item.product.price.toFixed(2)} × {item.qty} = R$ {(item.product.price * item.qty).toFixed(2)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(item.itemKey, -1)}>
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center text-sm font-medium">{item.qty}</span>
                        <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQty(item.itemKey, 1)}>
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeFromCart(item.itemKey)}>
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Cliente *</label>
                  <div className="relative">
                    <User className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="Nome" className="pl-8 h-9 text-sm" value={customer} onChange={(e) => setCustomer(e.target.value)} />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Telefone</label>
                  <div className="relative">
                    <Phone className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="(00) 00000-0000" className="pl-8 h-9 text-sm" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Pagamento</label>
                  <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}>
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_OPTIONS.map((pm) => (
                        <SelectItem key={pm.id} value={pm.id}>{pm.icon} {pm.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Origem</label>
                  <Select value={origin} onValueChange={(v) => setOrigin(v as OrderOrigin)}>
                    <SelectTrigger className="h-9 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdv">Balcão</SelectItem>
                      <SelectItem value="delivery">🛵 Entrega</SelectItem>
                      <SelectItem value="telefone">Telefone</SelectItem>
                      <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {isDelivery && (
                <div className="space-y-2 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Truck className="h-3.5 w-3.5" /> Dados da Entrega
                  </div>
                  {deliveryZones.length > 0 && (
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Zona / Bairro</label>
                      <Select
                        value={selectedZoneId || "manual"}
                        onValueChange={(v) => {
                          if (v === "manual") {
                            setSelectedZoneId(null);
                            setDeliveryFee(0);
                          } else {
                            setSelectedZoneId(v);
                            const zone = deliveryZones.find((z) => z.id === v);
                            if (zone) setDeliveryFee(zone.fee);
                          }
                        }}
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue placeholder="Selecione a zona" />
                        </SelectTrigger>
                        <SelectContent>
                          {deliveryZones.map((z) => (
                            <SelectItem key={z.id} value={z.id}>
                              {z.name} — R$ {z.fee.toFixed(2)}{z.estimated_time ? ` (${z.estimated_time})` : ""}
                            </SelectItem>
                          ))}
                          <SelectItem value="manual">✏️ Informar manualmente</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Endereço *</label>
                    <div className="relative">
                      <MapPin className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input placeholder="Rua, número, bairro..." className="pl-8 h-9 text-sm" value={address} onChange={(e) => setAddress(e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Taxa de Entrega (R$)</label>
                    <Input
                      type="number"
                      min="0"
                      step="0.5"
                      placeholder="0.00"
                      className="h-9 text-sm"
                      value={deliveryFee || ""}
                      onChange={(e) => {
                        setDeliveryFee(Number(e.target.value) || 0);
                        setSelectedZoneId(null);
                      }}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-muted-foreground">Observações</label>
                <Textarea placeholder="Sem cebola, bem passado..." className="text-sm h-16 resize-none" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>

              <div className="border-t pt-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>R$ {subtotal.toFixed(2)}</span>
                </div>
                {isDelivery && deliveryFee > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Taxa de entrega</span>
                    <span>R$ {deliveryFee.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold font-display">
                  <span>Total</span>
                  <span className="text-primary">R$ {total.toFixed(2)}</span>
                </div>
              </div>

              <Button
                className="w-full h-12 text-base font-display font-bold"
                size="lg"
                onClick={finalizeSale}
                disabled={orderCompleted || submitting}
              >
                {orderCompleted ? (
                  <><Check className="mr-2 h-5 w-5" /> Venda Registrada!</>
                ) : submitting ? (
                  "Registrando..."
                ) : (
                  <>Finalizar Venda • R$ {total.toFixed(2)}</>
                )}
               </Button>
             </CardContent>
           </Card>
 
           {/* Floating Cart Stats for Mobile/Tablet */}
           <div className="lg:hidden fixed bottom-6 left-6 right-6 bg-primary text-white p-4 rounded-2xl shadow-xl flex items-center justify-between">
             <div className="flex flex-col">
               <span className="text-[10px] uppercase font-bold opacity-80 tracking-wider">Total</span>
               <span className="text-xl font-bold font-display">R$ {total.toFixed(2)}</span>
             </div>
             <Button variant="secondary" className="font-bold rounded-xl" onClick={finalizeSale}>
               Finalizar <ShoppingBag className="ml-2 h-4 w-4" />
             </Button>
           </div>
         </div>
             </>
           ) : (
             <div className="flex-1 flex flex-col items-center justify-center p-12 text-center space-y-4">
               <div className="h-16 w-16 bg-slate-100 rounded-full flex items-center justify-center">
                 <History className="h-8 w-8 text-slate-400" />
               </div>
               <div>
                 <h3 className="text-lg font-bold text-slate-900">Histórico em Breve</h3>
                 <p className="text-slate-500 max-w-xs mx-auto">Esta aba permitirá visualizar e reimprimir os últimos pedidos realizados neste terminal.</p>
               </div>
               <Button variant="outline" onClick={() => setActiveTab("venda")} className="rounded-xl">
                 Voltar para Venda
               </Button>
             </div>
           )}
       </div>
     </div>
   );
 }
