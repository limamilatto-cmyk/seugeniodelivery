 import { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ShoppingCart, Store, Search, ClipboardList, Bell, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { StoreHero } from "@/components/store/StoreHero";
import { StoreCategories } from "@/components/store/StoreCategories";
import { StoreProductCard } from "@/components/store/StoreProductCard";
import { StoreCartOverlay } from "@/components/store/StoreCartOverlay";
import { StoreProductModal } from "@/components/store/StoreProductModal";
import { StorePizzaBySize } from "@/components/store/StorePizzaBySize";
import { StoreLunchModal } from "@/components/store/StoreLunchModal";
import pizzaSalgadaImg from "@/assets/pizza-salgada.jpg";
import pizzaDoceImg from "@/assets/pizza-doce.jpg";

const PIZZA_CAT_IMAGES: Record<string, string> = {
  "Pizza Salgada": pizzaSalgadaImg,
  "Pizza Doce": pizzaDoceImg,
};

const PIZZA_GROUP_NAME = "Pizza";

interface CategoryInfo {
  name: string;
  emoji: string | null;
}

const normalizeCategoryName = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

const isAcaiCategory = (name: string) => normalizeCategoryName(name) === "acai";
const isPizzaGroupCategory = (name: string) => normalizeCategoryName(name) === "pizza";

const buildCustomerCategories = (rawCategories: CategoryInfo[], pizzaCategoryNames: Set<string>): CategoryInfo[] => {
  if (pizzaCategoryNames.size === 0) return rawCategories;

  const withoutPizzaFlavorCategories = rawCategories.filter(
    (category) => !pizzaCategoryNames.has(category.name) || isPizzaGroupCategory(category.name)
  );

  if (withoutPizzaFlavorCategories.some((category) => isPizzaGroupCategory(category.name))) {
    return withoutPizzaFlavorCategories;
  }

  const groupedCategories = [...withoutPizzaFlavorCategories];
  const pizzaGroup: CategoryInfo = { name: PIZZA_GROUP_NAME, emoji: "🍕" };
  const acaiIndex = groupedCategories.findIndex((category) => isAcaiCategory(category.name));

  if (acaiIndex >= 0) {
    groupedCategories.splice(acaiIndex + 1, 0, pizzaGroup);
    return groupedCategories;
  }

  const firstPizzaIndex = rawCategories.findIndex((category) => pizzaCategoryNames.has(category.name));
  const insertIndex = firstPizzaIndex >= 0
    ? rawCategories.slice(0, firstPizzaIndex).filter((category) => !pizzaCategoryNames.has(category.name)).length
    : groupedCategories.length;

  groupedCategories.splice(insertIndex, 0, pizzaGroup);
  return groupedCategories;
};

interface StoreData {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  phone: string | null;
  address: string | null;
  opening_hours: string | null;
  estimated_prep_time: string | null;
  delivery_active: boolean;
  pickup_active: boolean;
  min_order: number;
  logo_url: string | null;
  banner_url: string | null;
  is_active: boolean;
  menu_layout: string;
  menu_color: string;
  pix_key: string | null;
  pix_qrcode_url: string | null;
  table_call_waiter: boolean;
  table_call_payment: boolean;
}
interface ProductData {
  id: string;
  name: string;
  description: string | null;
  price: number;
  emoji: string | null;
  image_url: string | null;
  category_name: string | null;
  category_id: string | null;
  allow_half: boolean;
  minSizePrice?: number;
  is_lunch_product?: boolean;
  print_role?: string;
}
interface SelectedAddon {
  id: string;
  name: string;
  price: number;
  qty: number;
}
interface SecondFlavor {
  id: string;
  name: string;
  price: number;
  emoji: string | null;
}
interface PizzaSize {
  id: string;
  name: string;
  price: number;
  sort_order?: number;
}
interface CartItem {
  cartKey: string;
  id: string;
  name: string;
  price: number;
  qty: number;
  emoji: string;
  addons: SelectedAddon[];
  addonsTotal: number;
  secondFlavor?: SecondFlavor;
  sizeName?: string;
  category?: string;
  print_role?: string;
}
export default function StorePage() {
  const {
    slug
  } = useParams<{
    slug: string;
  }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tableNumber = searchParams.get("mesa");
  const tableId = searchParams.get("table_id");
  const [storeData, setStoreData] = useState<StoreData | null>(null);
  const [products, setProducts] = useState<ProductData[]>([]);
  const [lunchProducts, setLunchProducts] = useState<ProductData[]>([]);
   const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [pizzaCategoryNames, setPizzaCategoryNames] = useState<Set<string>>(new Set());
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const isEditMode = window.location.pathname.endsWith("/editar");
  
  const [notFound, setNotFound] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<(ProductData & { preSelectedSize?: PizzaSize }) | null>(null);
  const [selectedLunchProduct, setSelectedLunchProduct] = useState<ProductData | null>(null);
  const [callingWaiter, setCallingWaiter] = useState(false);
  const [waiterCalled, setWaiterCalled] = useState(false);
  const [waiterComing, setWaiterComing] = useState(false);
  const [callingPayment, setCallingPayment] = useState(false);
  const [paymentCalled, setPaymentCalled] = useState(false);
  const [paymentComing, setPaymentComing] = useState(false);

  const handleCallWaiter = async () => {
    if (!storeData || !tableId || !tableNumber) return;
    setCallingWaiter(true);
    const { error } = await supabase.from("table_calls" as any).insert({
      store_id: storeData.id,
      table_id: tableId,
      table_number: parseInt(tableNumber),
      type: "waiter",
    });
    setCallingWaiter(false);
    if (!error) {
      setWaiterCalled(true);
      setTimeout(() => setWaiterCalled(false), 30000);
    }
  };

  const handleCallPayment = async () => {
    if (!storeData || !tableId || !tableNumber) return;
    setCallingPayment(true);
    const { error } = await supabase.from("table_calls" as any).insert({
      store_id: storeData.id,
      table_id: tableId,
      table_number: parseInt(tableNumber),
      type: "payment",
    });
    setCallingPayment(false);
    if (!error) {
      setPaymentCalled(true);
      setTimeout(() => setPaymentCalled(false), 30000);
    }
  };

  // Listen for staff answering calls
  useEffect(() => {
    if (!storeData || !tableId) return;
    const channel = supabase
      .channel(`customer-table-call-${tableId}`)
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "table_calls",
        filter: `table_id=eq.${tableId}`,
      }, (payload) => {
        const updated = payload.new as any;
        if (updated.status === "answered") {
          if (updated.type === "payment") {
            setPaymentCalled(false);
            setPaymentComing(true);
            setTimeout(() => setPaymentComing(false), 15000);
          } else {
            setWaiterCalled(false);
            setWaiterComing(true);
            setTimeout(() => setWaiterComing(false), 15000);
          }
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [storeData, tableId]);

  useEffect(() => {
    if (!slug) return;
    const fetchStore = async () => {
      setLoading(true);
      // Usa Edge Function pública para contornar RLS que exige EXECUTE em is_store_owner
      const { data: payload, error: fnError } = await supabase.functions.invoke("public-menu", {
        body: { slug },
      });
      if (fnError || !payload?.store) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      const store = payload.store;
      setStoreData(store as StoreData);
      const cats = payload.categories as any[];
      const categoryMap = new Map<string, string>();
      const halfCatIds = new Set<string>();
      const pizzaNames = new Set<string>();
      (cats || []).forEach((c: any) => {
        categoryMap.set(c.id, c.name);
        if (c.allow_half) {
          halfCatIds.add(c.id);
          pizzaNames.add(c.name);
        }
      });
      setPizzaCategoryNames(pizzaNames);
      const prods = payload.products as any[];
      const lunchProds = payload.lunch_products as any[];
      const productPrices = payload.product_prices as any[];

      const minPriceMap = new Map<string, number>();
      (productPrices || []).forEach((pp: any) => {
        if (pp.price > 0) {
          const current = minPriceMap.get(pp.product_id);
          if (!current || pp.price < current) {
            minPriceMap.set(pp.product_id, pp.price);
          }
        }
      });

      const mappedProducts: ProductData[] = (prods || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.price,
        emoji: p.emoji || "🍽️",
        image_url: (p as any).image_url,
        category_name: p.category_id ? categoryMap.get(p.category_id) || null : null,
        category_id: p.category_id,
        allow_half: p.category_id ? halfCatIds.has(p.category_id) : false,
        minSizePrice: minPriceMap.get(p.id),
        print_role: p.print_role || 'kitchen',
      }));
      setProducts(mappedProducts);

      const mappedLunchProducts: ProductData[] = (lunchProds || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        description: p.description || "Almoço Personalizado",
        price: Number(p.price),
        emoji: "🍱",
        image_url: p.image_url,
        category_name: "Almoço",
        category_id: "lunch_cat",
        allow_half: false,
        is_lunch_product: true,
      }));
      setLunchProducts(mappedLunchProducts);

       const categoryInfoMap = new Map<string, string | null>();
       (cats || []).forEach((c: any) => {
         categoryInfoMap.set(c.name, c.emoji);
       });
 
       // Show ALL active categories created in admin, even if they have no
       // products yet. Order follows the admin-defined sort_order.
       const categoriesWithEmoji = buildCustomerCategories(
          (cats || []).map((c: any) => ({ name: c.name, emoji: c.emoji || "🍽️" })),
          pizzaNames
        );
       const productCatNames = new Set(
         categoriesWithEmoji.map(c => c.name)
       );
 
       const lunchVisible = localStorage.getItem(`lunch_visible_${store.id}`) !== "false";
       if (lunchVisible && mappedLunchProducts.length > 0 && !productCatNames.has("Almoço")) {
         const lunchOrderRaw = localStorage.getItem(`lunch_sort_order_${store.id}`);
         const lunchIdx = lunchOrderRaw !== null
           ? Math.min(Math.max(Number(lunchOrderRaw), 0), categoriesWithEmoji.length)
           : categoriesWithEmoji.length;
         categoriesWithEmoji.splice(lunchIdx, 0, { name: "Almoço", emoji: "🍱" });
       }
       setCategories(categoriesWithEmoji);
      setLoading(false);
    };
    fetchStore();
  }, [slug]);

  // Realtime: quando o admin reordena/edita categorias, atualiza o cardápio ao vivo
  useEffect(() => {
    if (!storeData?.id) return;
    const refetchCats = async () => {
      const { data: payload } = await supabase.functions.invoke("public-menu", {
        body: { store_id: storeData.id },
      });
      const cats = (payload?.categories ?? []) as any[];
      const pizzaNames = new Set<string>();
      (cats || []).forEach((c: any) => { if (c.allow_half) pizzaNames.add(c.name); });
      setPizzaCategoryNames(pizzaNames);
      const list = buildCustomerCategories(
        (cats || []).map((c: any) => ({ name: c.name, emoji: c.emoji || "🍽️" })),
        pizzaNames
      );
      const lunchVisible = localStorage.getItem(`lunch_visible_${storeData.id}`) !== "false";
      if (lunchVisible && lunchProducts.length > 0 && !list.some(c => c.name === "Almoço")) {
        const raw = localStorage.getItem(`lunch_sort_order_${storeData.id}`);
        const idx = raw !== null ? Math.min(Math.max(Number(raw), 0), list.length) : list.length;
        list.splice(idx, 0, { name: "Almoço", emoji: "🍱" });
      }
      setCategories(list);
    };
    const channel = supabase
      .channel(`store-cats-${storeData.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "store_categories", filter: `store_id=eq.${storeData.id}` }, refetchCats)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [storeData?.id, lunchProducts.length]);

  const allStoreProducts = [...products, ...lunchProducts];
  const filtered = useMemo(() => {
    let list = allStoreProducts;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(q) || (p.description && p.description.toLowerCase().includes(q)));
    }
    if (selectedCategory === "Todos") {
      return list.filter(p => !p.allow_half);
    }
    return list.filter(p => {
      if (selectedCategory === PIZZA_GROUP_NAME) {
        return p.allow_half;
      }
      if (selectedCategory === "Almoço") {
        return p.category_name === "Almoço" || p.is_lunch_product;
      }
      return p.category_name === selectedCategory;
    });
  }, [allStoreProducts, selectedCategory, search]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>;
  }
  if (notFound) {
    return <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4 px-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <Store className="h-8 w-8 text-muted-foreground" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Loja não encontrada</h1>
        <p className="text-sm text-muted-foreground text-center">O link "{slug}" não existe ou está desativado.</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate("/")}>Voltar</Button>
          {isEditMode && (
            <Button size="sm" onClick={() => navigate("/admin")}>Ir para Admin</Button>
          )}
        </div>
      </div>;
  }
  const isPizzaCategory = selectedCategory !== "Todos" && pizzaCategoryNames.has(selectedCategory);
   const isStoreActive = storeData ? storeData.is_active : false;
   const isStoreClosed = !isStoreActive;
  const addToCart = (product: ProductData, addons: SelectedAddon[], qty: number, secondFlavor?: SecondFlavor, selectedSize?: PizzaSize) => {
    const addonKey = addons.map(a => `${a.id}:${a.qty}`).sort().join("|");
    const flavorKey = secondFlavor ? `__sf:${secondFlavor.id}` : "";
    const sizeKey = selectedSize ? `__sz:${selectedSize.id}` : "";
    const cartKey = `${product.id}__${addonKey}${flavorKey}${sizeKey}`;
    const addonsTotal = addons.reduce((sum, a) => sum + a.price * a.qty, 0);

    // Use size price if available, otherwise product price
    const productPrice = selectedSize ? selectedSize.price : product.price;
    const finalPrice = secondFlavor ? Math.max(productPrice, secondFlavor.price) : productPrice;
    
    setCart(prev => {
      const existing = prev.find(i => i.cartKey === cartKey);
      if (existing) {
        return prev.map(i => i.cartKey === cartKey ? {
          ...i,
          qty: i.qty + qty
        } : i);
      }
      return [...prev, {
        cartKey,
        id: product.id,
        name: product.name,
        price: finalPrice,
        qty,
        emoji: product.emoji || "🍽️",
        addons,
        addonsTotal,
        secondFlavor,
        sizeName: selectedSize?.name,
        category: product.category_name || undefined,
        description: product.description || undefined,
        print_role: product.print_role,
      }];
    });
  };
  const updateQty = (cartKey: string, delta: number) => {
    setCart(prev => prev.map(i => i.cartKey === cartKey ? {
      ...i,
      qty: i.qty + delta
    } : i).filter(i => i.qty > 0));
  };
  const goToCheckout = () => {
    setShowCart(false);
    navigate(`/${slug}/checkout`, {
      state: {
        cart,
        storeId: storeData?.id,
        storeName: storeData?.name,
        storePhone: storeData?.phone,
        pixKey: (storeData as any)?.pix_key || null,
        pixQrcodeUrl: (storeData as any)?.pix_qrcode_url || null,
        tableNumber,
        tableId
      }
    });
  };
  const cartTotal = cart.reduce((sum, i) => sum + (i.price + i.addonsTotal) * i.qty, 0);
  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const bgImageUrl = (storeData as any)?.menu_bg_image;
  const pizzaCategoryCards = (
    <div className="grid gap-3 sm:grid-cols-2">
      {Array.from(pizzaCategoryNames).map((catName) => {
        const catProducts = products.filter((product) => product.category_name === catName);
        const minPrice = catProducts.reduce((min, product) => {
          const price = product.minSizePrice || product.price;
          return price > 0 && (min === 0 || price < min) ? price : min;
        }, 0);

        return (
          <button
            key={catName}
            onClick={() => setSelectedCategory(catName)}
            className="relative flex items-center gap-4 overflow-hidden rounded-xl border bg-card text-left transition-all hover:border-primary/30 hover:shadow-md"
          >
            <div className="relative h-24 w-24 shrink-0">
              <img
                src={PIZZA_CAT_IMAGES[catName] || pizzaSalgadaImg}
                alt={catName}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="min-w-0 flex-1 py-3 pr-4">
              <h3 className="text-base font-bold text-foreground">{catName}</h3>
              <p className="text-xs text-muted-foreground">{catProducts.length} sabores</p>
              {minPrice > 0 && (
                <p className="mt-0.5 text-sm font-semibold text-primary">
                  A partir de R$ {minPrice.toFixed(2)}
                </p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );

  return <div className="min-h-screen pb-24 relative" style={bgImageUrl ? { backgroundImage: `url(${bgImageUrl})`, backgroundSize: "cover", backgroundPosition: "center", backgroundAttachment: "fixed" } : undefined}>
      {bgImageUrl && <div className="fixed inset-0 bg-white/85 backdrop-blur-sm -z-10" />}
      {!bgImageUrl && <div className="fixed inset-0 bg-white -z-10" />}
      {/* Header */}
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm">
        
      </header>

      {/* Hero Banner */}
      <StoreHero name={storeData?.name || "Loja"} description={storeData?.description} address={storeData?.address} estimatedPrepTime={storeData?.estimated_prep_time} logoUrl={storeData?.logo_url} bannerUrl={storeData?.banner_url} openingHours={storeData?.opening_hours} deliveryActive={storeData?.delivery_active} pickupActive={storeData?.pickup_active} isStoreActive={storeData?.is_active ?? true} phone={storeData?.phone} storeId={storeData?.id} />

      <div className="bg-white">
        {/* Categories */}
        <div className="mt-0">
          <StoreCategories categories={categories} selectedCategory={selectedCategory} onSelect={setSelectedCategory} />
        </div>

        {/* Search */}
        <div className="mx-auto max-w-5xl px-4 pt-4">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" />
            <Input 
              placeholder="Buscar no cardápio..." 
              className="h-11 rounded-xl border-slate-200 bg-gradient-to-b from-white to-slate-50/50 pl-10 text-sm shadow-sm transition-all focus-visible:bg-white focus-visible:ring-1 focus-visible:ring-primary/20" 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
            />
          </div>
        </div>

        {/* Products */}
        <div className="mx-auto max-w-5xl px-4 pt-4">
        {selectedCategory === PIZZA_GROUP_NAME && pizzaCategoryNames.size > 0 ? (
          <div className="space-y-4">
            <h2 className="px-1 text-lg font-bold text-foreground">Pizza</h2>
            {pizzaCategoryCards}
          </div>
        ) : filtered.length === 0 && selectedCategory === "Todos" && pizzaCategoryNames.size > 0 ? null :
         filtered.length === 0 ? <div className="py-16 text-center">
            <p className="text-sm text-muted-foreground">Nenhum produto encontrado.</p>
          </div> : isPizzaCategory && storeData?.id ? (
            <StorePizzaBySize
              products={filtered}
              storeId={storeData.id}
              onSelectProduct={(p, size) => {
                if (isStoreClosed) return;
                if (size) {
                  const price = (products.find(prod => prod.id === p.id) as any)?.prices?.[size.id] || 0;
                  setSelectedProduct({ 
                    ...p, 
                    preSelectedSize: { 
                      id: size.id, 
                      name: size.name, 
                      price: price, 
                      sort_order: size.sort_order 
                    } 
                  });
                } else {
                  setSelectedProduct(p);
                }
              }}
              disabled={isStoreClosed}
            />
          ) : selectedCategory === "Todos" ? (
            <div className="space-y-8">
              {categories.map(cat => {
                const catProds = filtered.filter(p => p.category_name === cat.name);
                if (cat.name === PIZZA_GROUP_NAME && pizzaCategoryNames.size > 0) {
                  return (
                    <div key={cat.name} className="space-y-4">
                      <h2 className="px-1 text-lg font-bold text-foreground">{cat.name}</h2>
                      {pizzaCategoryCards}
                    </div>
                  );
                }
                // Pizza categories já são exibidas nos cards do topo — pular aqui.
                if (pizzaCategoryNames.has(cat.name)) return null;
                return (
                  <div key={cat.name} className="space-y-4">
                    <h2 className="text-lg font-bold text-foreground px-1">{cat.name}</h2>
                    {catProds.length === 0 ? (
                      <p className="text-xs text-muted-foreground px-1">Em breve novos itens.</p>
                    ) : (
                    <div className={
                      storeData?.menu_layout === "list" ? "space-y-2" :
                      storeData?.menu_layout === "compact" ? "space-y-1" :
                      "grid gap-3 sm:grid-cols-2"
                    }>
                      {catProds.map(p => (
                        <StoreProductCard 
                          key={p.id} 
                          product={p} 
                          onAdd={() => !isStoreClosed && setSelectedProduct(p)} 
                          disabled={isStoreClosed} 
                          layout={(storeData?.menu_layout as any) || "grid"} 
                          menuColor={storeData?.menu_color || "default"} 
                          menuFont={(storeData as any)?.menu_font || "default"} 
                          menuBorderRadius={(storeData as any)?.menu_border_radius || "medium"} 
                          menuButtonStyle={(storeData as any)?.menu_button_style || "filled"} 
                          menuCustomColor={(storeData as any)?.menu_custom_color || undefined} 
                        />
                      ))}
                    </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={
              storeData?.menu_layout === "list" ? "space-y-2" :
              storeData?.menu_layout === "compact" ? "space-y-1" :
              "grid gap-3 sm:grid-cols-2"
            }>
              {filtered.map(p => (
                <StoreProductCard 
                  key={p.id} 
                  product={p} 
                  onAdd={() => !isStoreClosed && setSelectedProduct(p)} 
                  disabled={isStoreClosed} 
                  layout={(storeData?.menu_layout as any) || "grid"} 
                  menuColor={storeData?.menu_color || "default"} 
                  menuFont={(storeData as any)?.menu_font || "default"} 
                  menuBorderRadius={(storeData as any)?.menu_border_radius || "medium"} 
                  menuButtonStyle={(storeData as any)?.menu_button_style || "filled"} 
                  menuCustomColor={(storeData as any)?.menu_custom_color || undefined} 
                />
              ))}
            </div>
          )}
      </div>

      {/* Feito por Seu Gênio */}
      <a
        href="https://seugeniodelivery.lovable.app"
        target="_blank"
        rel="noopener noreferrer"
        className="mx-auto my-6 flex flex-col items-center gap-1 text-xs text-muted-foreground transition-opacity hover:opacity-80"
      >
        <span>Feito por</span>
        <img
          src="/logo-seu-genio.png"
          alt="Seu Gênio Delivery"
          className="h-8 w-auto object-contain"
        />
      </a>

      {/* Product detail modals */}
      {selectedProduct && !selectedProduct.category_name?.toLowerCase().includes("almoço") && (
        <StoreProductModal 
          product={selectedProduct} 
          isPizzaCategory={selectedProduct.allow_half} 
          sameCategoryProducts={selectedProduct.allow_half ? products.filter(p => p.allow_half) : undefined} 
          storeId={storeData?.id} 
          onClose={() => setSelectedProduct(null)} 
          onAddToCart={addToCart} 
        />
      )}

      {selectedProduct && (selectedProduct.category_name?.toLowerCase().includes("almoço") || selectedProduct.is_lunch_product) && (
        <StoreLunchModal
          storeId={storeData?.id || ""}
          product={{ 
            id: selectedProduct.id, 
            name: selectedProduct.name, 
            price: selectedProduct.price, 
            emoji: selectedProduct.emoji || "🍱",
            image_url: selectedProduct.image_url,
            is_lunch_product: selectedProduct.is_lunch_product 
          }}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={addToCart}
        />
      )}

      {/* Cart overlay */}
      {showCart && <StoreCartOverlay cart={cart} cartTotal={cartTotal} onUpdateQty={updateQty} onClose={() => setShowCart(false)} onCheckout={goToCheckout} />}

      {/* Floating cart button */}
      {cartCount > 0 && !showCart && !isStoreClosed && <div className="fixed bottom-4 left-4 right-4 z-20 mx-auto max-w-5xl">
          <Button className="w-full h-14 rounded-2xl text-base font-semibold shadow-lg" onClick={() => setShowCart(true)}>
            <ShoppingCart className="mr-2 h-5 w-5" />
            Ver carrinho • {cartCount} {cartCount === 1 ? "item" : "itens"} • R$ {cartTotal.toFixed(2)}
          </Button>
        </div>}

      {/* Table action buttons */}
      {tableId && tableNumber && !isStoreClosed && (storeData?.table_call_waiter || storeData?.table_call_payment) && (
        <div className={`fixed z-20 right-4 flex flex-col items-end gap-2 ${
          cartCount > 0 && !showCart ? "bottom-20" : "bottom-4"
        }`}>
          {/* Coming notifications (balloon above buttons) */}
          {waiterComing && (
            <div className="flex items-center gap-3 rounded-2xl bg-success px-4 py-3 shadow-xl text-success-foreground animate-bounce max-w-[260px]">
              <span className="text-xl">🏃‍♂️</span>
              <div>
                <p className="font-bold text-xs">Garçom a caminho!</p>
                <p className="text-[10px] opacity-90">Já estamos indo até sua mesa.</p>
              </div>
            </div>
          )}
          {paymentComing && (
            <div className="flex items-center gap-3 rounded-2xl bg-success px-4 py-3 shadow-xl text-success-foreground animate-bounce max-w-[260px]">
              <span className="text-xl">💳</span>
              <div>
                <p className="font-bold text-xs">Atendente a caminho!</p>
                <p className="text-[10px] opacity-90">Indo com a maquininha.</p>
              </div>
            </div>
          )}

          {/* Payment button (above waiter button) */}
          {storeData?.table_call_payment && (
            <button
              onClick={handleCallPayment}
              disabled={callingPayment || paymentCalled || paymentComing}
              className={`flex items-center gap-2 rounded-full px-4 py-3 shadow-lg text-sm font-semibold transition-all ${
                paymentComing
                  ? "bg-success text-success-foreground"
                  : paymentCalled
                    ? "bg-success text-success-foreground"
                    : "bg-primary text-primary-foreground hover:bg-primary/90"
              }`}
            >
              <CreditCard className={`h-4 w-4 ${callingPayment ? "animate-spin" : ""}`} />
              {paymentComing ? "💳 A caminho!" : paymentCalled ? "Pagamento solicitado!" : "Pagar no Cartão"}
            </button>
          )}

          {/* Waiter button */}
          {storeData?.table_call_waiter && (
            <button
              onClick={handleCallWaiter}
              disabled={callingWaiter || waiterCalled || waiterComing}
              className={`flex items-center gap-2 rounded-full px-4 py-3 shadow-lg text-sm font-semibold transition-all ${
                waiterComing
                  ? "bg-success text-success-foreground"
                  : waiterCalled
                    ? "bg-success text-success-foreground"
                    : "bg-warning text-warning-foreground hover:bg-warning/90"
              }`}
            >
              <Bell className={`h-4 w-4 ${callingWaiter ? "animate-spin" : waiterCalled || waiterComing ? "" : "animate-bounce"}`} />
              {waiterComing ? "🏃 A caminho!" : waiterCalled ? "Garçom chamado!" : "Chamar Garçom"}
            </button>
          )}
        </div>
      )}
      </div>
    </div>;
}