import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Minus, ShoppingBag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface StoreProduct {
  id: string;
  name: string;
  price: number;
  emoji: string | null;
  category_name?: string;
  category_id: string | null;
}

interface StoreCategory {
  id: string;
  name: string;
}

interface NewItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  emoji: string;
  category?: string;
  addons: any[];
}

interface OrderAddItemsDialogProps {
  storeId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (items: NewItem[]) => void;
}

export function OrderAddItemsDialog({ storeId, open, onOpenChange, onConfirm }: OrderAddItemsDialogProps) {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Map<string, NewItem>>(new Map());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !storeId) return;
    setLoading(true);
    const fetchData = async () => {
      const [prodRes, catRes] = await Promise.all([
        supabase
          .from("store_products")
          .select("id, name, price, emoji, category_id")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("sort_order"),
        supabase
          .from("store_categories")
          .select("id, name")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("sort_order"),
      ]);

      const cats = (catRes.data || []) as StoreCategory[];
      setCategories(cats);

      const catMap = new Map(cats.map((c) => [c.id, c.name]));
      const prods = ((prodRes.data || []) as any[]).map((p) => ({
        ...p,
        category_name: p.category_id ? catMap.get(p.category_id) || undefined : undefined,
      }));
      setProducts(prods);
      setLoading(false);
    };
    fetchData();
    setCart(new Map());
    setSearch("");
    setSelectedCategory("Todos");
  }, [open, storeId]);

  const filteredProducts = useMemo(() => {
    let result = products;
    if (selectedCategory !== "Todos") {
      const cat = categories.find((c) => c.name === selectedCategory);
      if (cat) result = result.filter((p) => p.category_id === cat.id);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((p) => p.name.toLowerCase().includes(q));
    }
    return result;
  }, [products, categories, selectedCategory, search]);

  const updateQty = (product: StoreProduct, delta: number) => {
    setCart((prev) => {
      const next = new Map(prev);
      const existing = next.get(product.id);
      if (existing) {
        const newQty = existing.qty + delta;
        if (newQty <= 0) {
          next.delete(product.id);
        } else {
          next.set(product.id, { ...existing, qty: newQty });
        }
      } else if (delta > 0) {
        next.set(product.id, {
          id: product.id,
          name: product.name,
          price: product.price,
          qty: 1,
          emoji: product.emoji || "🍽️",
          category: product.category_name,
          addons: [],
        });
      }
      return next;
    });
  };

  const cartItems = Array.from(cart.values());
  const cartTotal = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  const cartCount = cartItems.reduce((sum, i) => sum + i.qty, 0);

  const handleConfirm = () => {
    onConfirm(cartItems);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            Adicionar Itens ao Pedido
          </DialogTitle>
        </DialogHeader>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar produto..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Category filters */}
        <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
          {["Todos", ...categories.map((c) => c.name)].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                selectedCategory === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product list */}
        <div className="flex-1 overflow-y-auto space-y-1 min-h-0 max-h-[40vh]">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : filteredProducts.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">Nenhum produto encontrado</p>
          ) : (
            filteredProducts.map((product) => {
              const inCart = cart.get(product.id);
              return (
                <div
                  key={product.id}
                  className="flex items-center gap-3 rounded-lg border p-2.5 hover:bg-muted/50 transition-colors"
                >
                  <span className="text-xl shrink-0">{product.emoji || "🍽️"}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{product.name}</div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        R$ {product.price.toFixed(2)}
                      </span>
                      {product.category_name && (
                        <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                          {product.category_name}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {inCart ? (
                      <>
                        <button
                          className="flex h-7 w-7 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
                          onClick={() => updateQty(product, -1)}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-sm font-semibold">{inCart.qty}</span>
                        <button
                          className="flex h-7 w-7 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
                          onClick={() => updateQty(product, 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        onClick={() => updateQty(product, 1)}
                      >
                        <Plus className="h-3 w-3 mr-1" />
                        Adicionar
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Cart summary */}
        {cartCount > 0 && (
          <div className="rounded-lg bg-muted p-3 space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">
              {cartCount} {cartCount === 1 ? "item" : "itens"} selecionados
            </p>
            {cartItems.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>{item.qty}x {item.name}</span>
                <span className="font-medium">R$ {(item.price * item.qty).toFixed(2)}</span>
              </div>
            ))}
            <div className="flex justify-between font-bold text-sm border-t pt-1.5 mt-1.5">
              <span>Subtotal dos novos itens</span>
              <span>R$ {cartTotal.toFixed(2)}</span>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleConfirm} disabled={cartCount === 0}>
            Adicionar {cartCount > 0 ? `${cartCount} ${cartCount === 1 ? "item" : "itens"}` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
