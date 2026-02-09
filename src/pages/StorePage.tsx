import { useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ShoppingCart, Store, Search, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { StoreHero } from "@/components/store/StoreHero";
import { StoreCategories } from "@/components/store/StoreCategories";
import { StoreProductCard } from "@/components/store/StoreProductCard";
import { StoreCartOverlay } from "@/components/store/StoreCartOverlay";
import { StoreProductModal } from "@/components/store/StoreProductModal";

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
}

export default function StorePage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tableNumber = searchParams.get("mesa");
  const tableId = searchParams.get("table_id");
  const [storeData, setStoreData] = useState<StoreData | null>(null);
  const [products, setProducts] = useState<ProductData[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductData | null>(null);

  useEffect(() => {
    if (!slug) return;

    const fetchStore = async () => {
      setLoading(true);
      const { data: store, error } = await supabase
        .from("stores")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (error || !store) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setStoreData(store as StoreData);

      const { data: cats } = await supabase
        .from("store_categories")
        .select("id, name")
        .eq("store_id", store.id)
        .eq("is_active", true)
        .order("sort_order");

      const categoryMap = new Map<string, string>();
      (cats || []).forEach((c: any) => categoryMap.set(c.id, c.name));

      const { data: prods } = await supabase
        .from("store_products")
        .select("*")
        .eq("store_id", store.id)
        .eq("is_active", true)
        .order("sort_order");

      const mappedProducts: ProductData[] = (prods || []).map((p: any) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        price: p.price,
        emoji: p.emoji || "🍽️",
        image_url: p.image_url,
        category_name: p.category_id ? categoryMap.get(p.category_id) || null : null,
        category_id: p.category_id,
      }));

      setProducts(mappedProducts);
      const uniqueCats = Array.from(new Set(mappedProducts.map((p) => p.category_name).filter(Boolean))) as string[];
      setCategories(uniqueCats);
      setLoading(false);
    };

    fetchStore();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4 px-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <Store className="h-8 w-8 text-muted-foreground" />
        </div>
        <h1 className="text-xl font-bold text-foreground">Loja não encontrada</h1>
        <p className="text-sm text-muted-foreground text-center">O link "{slug}" não existe ou está desativado.</p>
        <Button variant="outline" size="sm" onClick={() => navigate("/")}>Voltar</Button>
      </div>
    );
  }

  const filtered = products.filter((p) => {
    const matchCategory = selectedCategory === "Todos" || p.category_name === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  const isStoreClosed = storeData ? !storeData.is_active : false;

  const addToCart = (product: ProductData, addons: SelectedAddon[], qty: number, secondFlavor?: SecondFlavor) => {
    // Create a unique key based on product + addons + second flavor combination
    const addonKey = addons.map((a) => `${a.id}:${a.qty}`).sort().join("|");
    const flavorKey = secondFlavor ? `__sf:${secondFlavor.id}` : "";
    const cartKey = `${product.id}__${addonKey}${flavorKey}`;
    const addonsTotal = addons.reduce((sum, a) => sum + a.price * a.qty, 0);

    // If meio a meio, use the more expensive pizza price
    const finalPrice = secondFlavor
      ? Math.max(product.price, secondFlavor.price)
      : product.price;

    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === cartKey);
      if (existing) {
        return prev.map((i) =>
          i.cartKey === cartKey ? { ...i, qty: i.qty + qty } : i
        );
      }
      return [
        ...prev,
        {
          cartKey,
          id: product.id,
          name: product.name,
          price: finalPrice,
          qty,
          emoji: product.emoji || "🍽️",
          addons,
          addonsTotal,
          secondFlavor,
        },
      ];
    });
  };

  const updateQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev.map((i) => (i.cartKey === cartKey ? { ...i, qty: i.qty + delta } : i)).filter((i) => i.qty > 0)
    );
  };

  const goToCheckout = () => {
    setShowCart(false);
    navigate(`/${slug}/checkout`, {
      state: {
        cart,
        storeId: storeData?.id,
        storeName: storeData?.name,
        tableNumber,
        tableId,
      },
    });
  };

  const cartTotal = cart.reduce((sum, i) => sum + (i.price + i.addonsTotal) * i.qty, 0);
  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <span className="text-base font-bold text-foreground">
            {storeData?.name || "Loja"}
            {tableNumber && (
              <span className="ml-2 inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                Mesa {tableNumber}
              </span>
            )}
          </span>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => navigate(`/${slug}/meus-pedidos`)}>
              <ClipboardList className="h-4.5 w-4.5" />
            </Button>
            <Button variant="ghost" size="icon" className="relative h-9 w-9" onClick={() => setShowCart(!showCart)}>
              <ShoppingCart className="h-4.5 w-4.5" />
              {cartCount > 0 && (
                <Badge className="absolute -right-1 -top-1 h-4.5 w-4.5 items-center justify-center rounded-full bg-primary p-0 text-[10px] text-primary-foreground">
                  {cartCount}
                </Badge>
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <StoreHero
        name={storeData?.name || "Loja"}
        description={storeData?.description}
        address={storeData?.address}
        estimatedPrepTime={storeData?.estimated_prep_time}
        logoUrl={storeData?.logo_url}
        bannerUrl={storeData?.banner_url}
        openingHours={storeData?.opening_hours}
        deliveryActive={storeData?.delivery_active}
        pickupActive={storeData?.pickup_active}
        isStoreActive={storeData?.is_active ?? true}
      />

      {/* Categories */}
      <div className="mt-4">
        <StoreCategories
          categories={categories}
          selectedCategory={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </div>

      {/* Search */}
      <div className="mx-auto max-w-5xl px-4 pt-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar no cardápio..."
            className="h-10 rounded-xl border-muted bg-muted/50 pl-10 text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Products */}
      <div className="mx-auto max-w-5xl px-4 pt-4">
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-muted-foreground">Nenhum produto encontrado.</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filtered.map((p) => (
              <StoreProductCard
                key={p.id}
                product={p}
                onAdd={() => !isStoreClosed && setSelectedProduct(p)}
                disabled={isStoreClosed}
              />
            ))}
          </div>
        )}
      </div>

      {/* Product detail modal */}
      {selectedProduct && (
        <StoreProductModal
          product={selectedProduct}
          isPizzaCategory={selectedProduct.category_name?.toLowerCase() === "pizza"}
          sameCategoryProducts={
            selectedProduct.category_name?.toLowerCase() === "pizza"
              ? products.filter((p) => p.category_name?.toLowerCase() === "pizza")
              : undefined
          }
          onClose={() => setSelectedProduct(null)}
          onAddToCart={addToCart}
        />
      )}

      {/* Cart overlay */}
      {showCart && (
        <StoreCartOverlay
          cart={cart}
          cartTotal={cartTotal}
          onUpdateQty={updateQty}
          onClose={() => setShowCart(false)}
          onCheckout={goToCheckout}
        />
      )}

      {/* Floating cart button */}
      {cartCount > 0 && !showCart && !isStoreClosed && (
        <div className="fixed bottom-4 left-4 right-4 z-20 mx-auto max-w-5xl">
          <Button className="w-full h-14 rounded-2xl text-base font-semibold shadow-lg" onClick={() => setShowCart(true)}>
            <ShoppingCart className="mr-2 h-5 w-5" />
            Ver carrinho • {cartCount} {cartCount === 1 ? "item" : "itens"} • R$ {cartTotal.toFixed(2)}
          </Button>
        </div>
      )}
    </div>
  );
}
