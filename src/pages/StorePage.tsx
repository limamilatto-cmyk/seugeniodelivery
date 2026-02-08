import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Plus, Minus, Store, MapPin, Clock, Search, User, ClipboardList } from "lucide-react";
import { Input } from "@/components/ui/input";
import { MOCK_PRODUCTS } from "@/types/delivery";
import { usePhase4 } from "@/contexts/Phase4Context";

const categories = ["Todos", "Hambúrgueres", "Pizzas", "Bebidas", "Acompanhamentos", "Sobremesas"];

interface CartItem {
  id: number;
  name: string;
  price: number;
  qty: number;
  emoji: string;
}

export default function StorePage() {
  const navigate = useNavigate();
  const { banners, storeSettings } = usePhase4();
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [search, setSearch] = useState("");

  const activeProducts = MOCK_PRODUCTS.filter((p) => p.active);
  const filtered = activeProducts.filter((p) => {
    const matchCategory = selectedCategory === "Todos" || p.category === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  const addToCart = (product: typeof activeProducts[0]) => {
    setCart((prev) => {
      const exists = prev.find((i) => i.id === product.id);
      if (exists) return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { id: product.id, name: product.name, price: product.price, qty: 1, emoji: product.emoji }];
    });
  };

  const goToCheckout = () => {
    setShowCart(false);
    navigate("/checkout", { state: { cart } });
  };

  const updateQty = (id: number, delta: number) => {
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
            <span className="font-display text-xl font-bold">{storeSettings.name || "DeliveryApp"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate("/meus-pedidos")}>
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
          <h1 className="font-display text-2xl font-bold">{storeSettings.name || "Bem-vindo!"} 👋</h1>
          <p className="mt-1 opacity-90">O melhor delivery da região</p>
          <div className="mt-3 flex gap-4 text-sm opacity-80">
            <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {storeSettings.estimatedPrepTime || "30-50 min"}</span>
            <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {storeSettings.address || "Taxa: R$ 5,00"}</span>
          </div>
        </div>

        {/* Banners */}
        {banners.filter((b) => b.active && b.position === "topo").length > 0 && (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {banners.filter((b) => b.active && b.position === "topo").map((banner) => (
              <div key={banner.id} className="shrink-0 rounded-xl bg-accent/10 border border-accent/20 p-4 min-w-[260px]">
                <h3 className="font-display font-bold text-sm">{banner.title}</h3>
                {banner.description && <p className="text-xs text-muted-foreground mt-1">{banner.description}</p>}
              </div>
            ))}
          </div>
        )}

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
        <div className="flex gap-2 overflow-x-auto pb-2">
          {categories.map((cat) => (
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

        {/* Products */}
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
