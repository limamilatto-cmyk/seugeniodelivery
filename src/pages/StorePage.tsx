import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Plus, Minus, Store, MapPin, Clock, Search, ClipboardList } from "lucide-react";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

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

interface CartItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  emoji: string;
}

export default function StorePage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [storeData, setStoreData] = useState<StoreData | null>(null);
  const [products, setProducts] = useState<ProductData[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;

    const fetchStore = async () => {
      setLoading(true);
      // Fetch store by slug
      const { data: store, error } = await supabase
        .from("stores")
        .select("*")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

      if (error || !store) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setStoreData(store as StoreData);

      // Fetch categories
      const { data: cats } = await supabase
        .from("store_categories")
        .select("id, name")
        .eq("store_id", store.id)
        .eq("is_active", true)
        .order("sort_order");

      const categoryMap = new Map<string, string>();
      (cats || []).forEach((c: any) => categoryMap.set(c.id, c.name));

      // Fetch products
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
      <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4">
        <Store className="h-16 w-16 text-muted-foreground" />
        <h1 className="font-display text-2xl font-bold">Loja não encontrada</h1>
        <p className="text-muted-foreground">O link "{slug}" não existe ou está desativado.</p>
        <Button variant="outline" onClick={() => navigate("/")}>Voltar</Button>
      </div>
    );
  }

  const allCategories = ["Todos", ...categories];
  const filtered = products.filter((p) => {
    const matchCategory = selectedCategory === "Todos" || p.category_name === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  const addToCart = (product: ProductData) => {
    setCart((prev) => {
      const exists = prev.find((i) => i.id === product.id);
      if (exists) return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { id: product.id, name: product.name, price: product.price, qty: 1, emoji: product.emoji || "🍽️" }];
    });
  };

  const goToCheckout = () => {
    setShowCart(false);
    navigate(`/${slug}/checkout`, { state: { cart, storeId: storeData?.id, storeName: storeData?.name } });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const cartTotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
              <Store className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-xl font-bold">{storeData?.name || "Loja"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate(`/${slug}/meus-pedidos`)}>
              <ClipboardList className="h-5 w-5" />
            </Button>
            <Button variant="outline" className="relative" onClick={() => setShowCart(!showCart)}>
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && (
                <Badge className="absolute -right-2 -top-2 h-5 w-5 items-center justify-center rounded-full bg-primary p-0 text-xs text-primary-foreground">
                  {cartCount}
                </Badge>
              )}
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-6 space-y-6">
        {/* Store info */}
        <div className="rounded-2xl bg-gradient-to-r from-primary to-accent p-6 text-primary-foreground">
          <h1 className="font-display text-2xl font-bold">{storeData?.name} 👋</h1>
          <p className="mt-1 opacity-90">{storeData?.description || "O melhor delivery da região"}</p>
          <div className="mt-3 flex gap-4 text-sm opacity-80">
            <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {storeData?.estimated_prep_time || "30-50 min"}</span>
            {storeData?.address && (
              <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {storeData.address}</span>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar no cardápio..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Categories */}
        {categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2">
            {allCategories.map((cat) => (
              <Button
                key={cat}
                variant={selectedCategory === cat ? "default" : "outline"}
                size="sm"
                className="shrink-0 rounded-full"
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>
        )}

        {/* Products */}
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            <p>Nenhum produto encontrado.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((p) => (
              <Card key={p.id} className="overflow-hidden">
                <CardContent className="flex gap-4 p-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-muted text-4xl">
                    {p.emoji}
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <h3 className="font-medium">{p.name}</h3>
                      <p className="text-xs text-muted-foreground line-clamp-2">{p.description}</p>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-primary">R$ {p.price.toFixed(2)}</span>
                      <Button size="sm" onClick={() => addToCart(p)}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Cart overlay */}
      {showCart && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-foreground/40 sm:items-center" onClick={() => setShowCart(false)}>
          <div className="w-full max-w-lg rounded-t-2xl bg-background p-6 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-display text-xl font-bold mb-4">
              <ShoppingCart className="inline mr-2 h-5 w-5" /> Seu Carrinho
            </h2>
            {cart.length === 0 ? (
              <p className="text-muted-foreground py-8 text-center">Seu carrinho está vazio</p>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div>
                      <div className="font-medium">{item.name}</div>
                      <div className="text-sm text-muted-foreground">R$ {item.price.toFixed(2)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQty(item.id, -1)}>
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-6 text-center font-medium">{item.qty}</span>
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateQty(item.id, 1)}>
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
                <div className="border-t pt-4 flex items-center justify-between">
                  <span className="font-display text-lg font-bold">Total: R$ {cartTotal.toFixed(2)}</span>
                  <Button size="lg" onClick={goToCheckout}>Finalizar Pedido</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating cart button */}
      {cartCount > 0 && !showCart && (
        <div className="fixed bottom-4 left-4 right-4 z-20 mx-auto max-w-5xl">
          <Button className="w-full h-14 rounded-2xl text-base shadow-lg" onClick={() => setShowCart(true)}>
            <ShoppingCart className="mr-2 h-5 w-5" />
            Ver carrinho • {cartCount} {cartCount === 1 ? "item" : "itens"} • R$ {cartTotal.toFixed(2)}
          </Button>
        </div>
      )}
    </div>
  );
}
