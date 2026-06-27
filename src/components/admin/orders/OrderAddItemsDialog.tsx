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
import { Search, Plus, Minus, ShoppingBag, ArrowLeft, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ProductEmoji } from "@/lib/productPlaceholder";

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

interface Addon {
  id: string;
  name: string;
  price: number;
  is_charged: boolean;
  max_items: number;
}

interface SelectedAddon {
  id: string;
  name: string;
  price: number;
  qty: number;
}

interface NewItem {
  id: string;
  name: string;
  price: number;
  qty: number;
  emoji: string;
  category?: string;
  addons: SelectedAddon[];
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
  const [cart, setCart] = useState<NewItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Addon selection step
  const [addonProduct, setAddonProduct] = useState<StoreProduct | null>(null);
  const [productAddons, setProductAddons] = useState<Addon[]>([]);
  const [selectedAddons, setSelectedAddons] = useState<Record<string, number>>({});
  const [addonQty, setAddonQty] = useState(1);
  const [loadingAddons, setLoadingAddons] = useState(false);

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
    setCart([]);
    setSearch("");
    setSelectedCategory("Todos");
    setAddonProduct(null);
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

  // Open addon selection for a product
  const handleSelectProduct = async (product: StoreProduct) => {
    setLoadingAddons(true);
    setAddonProduct(product);
    setSelectedAddons({});
    setAddonQty(1);

    const { data } = await supabase
      .from("store_product_addons")
      .select("id, name, price, is_charged, max_items")
      .eq("product_id", product.id)
      .eq("is_active", true)
      .order("created_at");

    setProductAddons((data || []) as Addon[]);
    setLoadingAddons(false);
  };

  const toggleAddon = (addon: Addon) => {
    setSelectedAddons((prev) => {
      const current = prev[addon.id] || 0;
      if (current > 0) {
        const next = { ...prev };
        delete next[addon.id];
        return next;
      }
      return { ...prev, [addon.id]: 1 };
    });
  };

  const updateAddonQty = (addonId: string, delta: number, maxItems: number) => {
    setSelectedAddons((prev) => {
      const current = prev[addonId] || 0;
      const next = current + delta;
      if (next <= 0) {
        const updated = { ...prev };
        delete updated[addonId];
        return updated;
      }
      if (maxItems > 0 && next > maxItems) return prev;
      return { ...prev, [addonId]: next };
    });
  };

  const handleAddWithAddons = () => {
    if (!addonProduct) return;

    const addons: SelectedAddon[] = productAddons
      .filter((a) => selectedAddons[a.id])
      .map((a) => ({
        id: a.id,
        name: a.name,
        price: a.is_charged ? a.price : 0,
        qty: selectedAddons[a.id],
      }));

    const item: NewItem = {
      id: addonProduct.id,
      name: addonProduct.name,
      price: addonProduct.price,
      qty: addonQty,
      emoji: addonProduct.emoji || "🍽️",
      category: addonProduct.category_name,
      addons,
    };

    setCart((prev) => [...prev, item]);
    setAddonProduct(null);
    setProductAddons([]);
    setSelectedAddons({});
  };

  const removeFromCart = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const cartTotal = cart.reduce((sum, item) => {
    const addonsTotal = item.addons.reduce((s, a) => s + a.price * a.qty, 0);
    return sum + (item.price + addonsTotal) * item.qty;
  }, 0);
  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  const handleConfirm = () => {
    onConfirm(cart);
    onOpenChange(false);
  };

  // Addon step price calc
  const addonStepTotal = addonProduct
    ? (() => {
        const addonsSum = productAddons
          .filter((a) => selectedAddons[a.id])
          .reduce((s, a) => s + (a.is_charged ? a.price * (selectedAddons[a.id] || 0) : 0), 0);
        return (addonProduct.price + addonsSum) * addonQty;
      })()
    : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] flex flex-col">
        {addonProduct ? (
          // ===== ADDON SELECTION STEP =====
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <button onClick={() => setAddonProduct(null)} className="rounded-full p-1 hover:bg-muted">
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <ProductEmoji emoji={addonProduct.emoji} className="text-xl" imgClassName="h-6 w-6 object-contain" />
                {addonProduct.name}
              </DialogTitle>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto space-y-4 min-h-0 max-h-[50vh]">
              {/* Price */}
              <div className="text-sm font-bold">R$ {addonProduct.price.toFixed(2)}</div>

              {/* Quantity */}
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium">Quantidade</span>
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    className="flex h-8 w-8 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
                    onClick={() => setAddonQty((q) => Math.max(1, q - 1))}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center font-semibold">{addonQty}</span>
                  <button
                    className="flex h-8 w-8 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
                    onClick={() => setAddonQty((q) => q + 1)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Addons */}
              {loadingAddons ? (
                <div className="flex items-center justify-center py-6">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </div>
              ) : productAddons.length > 0 ? (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Adicionais</h3>
                  {productAddons.map((addon) => {
                    const qty = selectedAddons[addon.id] || 0;
                    const isSelected = qty > 0;
                    return (
                      <div
                        key={addon.id}
                        className={`flex items-center gap-3 rounded-lg border p-2.5 transition-colors ${
                          isSelected ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                        }`}
                      >
                        <button
                          onClick={() => toggleAddon(addon)}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                            isSelected
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-muted-foreground/30"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium">{addon.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {addon.is_charged
                              ? `R$ ${addon.price.toFixed(2)}`
                              : "Grátis"}
                            {addon.max_items > 0 && ` • Máx: ${addon.max_items}`}
                          </div>
                        </div>
                        {isSelected && (addon.max_items === 0 || addon.max_items > 1) && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              className="flex h-6 w-6 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
                              onClick={() => updateAddonQty(addon.id, -1, addon.max_items)}
                            >
                              <Minus className="h-2.5 w-2.5" />
                            </button>
                            <span className="w-4 text-center text-xs font-semibold">{qty}</span>
                            <button
                              className="flex h-6 w-6 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
                              onClick={() => updateAddonQty(addon.id, 1, addon.max_items)}
                            >
                              <Plus className="h-2.5 w-2.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Este produto não possui adicionais.
                </p>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setAddonProduct(null)}>Voltar</Button>
              <Button onClick={handleAddWithAddons}>
                Adicionar • R$ {addonStepTotal.toFixed(2)}
              </Button>
            </DialogFooter>
          </>
        ) : (
          // ===== PRODUCT LIST STEP =====
          <>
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
                filteredProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => handleSelectProduct(product)}
                    className="flex w-full items-center gap-3 rounded-lg border p-2.5 hover:bg-muted/50 transition-colors text-left"
                  >
                    <ProductEmoji emoji={product.emoji} className="text-xl shrink-0" imgClassName="h-6 w-6 shrink-0 object-contain" />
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
                    <Plus className="h-4 w-4 text-muted-foreground shrink-0" />
                  </button>
                ))
              )}
            </div>

            {/* Cart summary */}
            {cart.length > 0 && (
              <div className="rounded-lg bg-muted p-3 space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">
                  {cartCount} {cartCount === 1 ? "item" : "itens"} selecionados
                </p>
                {cart.map((item, idx) => {
                  const addonsSum = item.addons.reduce((s, a) => s + a.price * a.qty, 0);
                  return (
                    <div key={idx} className="space-y-0.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex-1">{item.qty}x {item.name}</span>
                        <span className="font-medium mr-2">R$ {((item.price + addonsSum) * item.qty).toFixed(2)}</span>
                        <button
                          onClick={() => removeFromCart(idx)}
                          className="text-xs text-destructive hover:underline"
                        >
                          ✕
                        </button>
                      </div>
                      {item.addons.length > 0 && (
                        <div className="ml-4 space-y-0.5">
                          {item.addons.map((a) => (
                            <div key={a.id} className="text-xs text-muted-foreground">
                              + {a.name} {a.qty > 1 ? `x${a.qty}` : ""} {a.price > 0 ? `R$ ${(a.price * a.qty).toFixed(2)}` : "Grátis"}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                <div className="flex justify-between font-bold text-sm border-t pt-1.5 mt-1.5">
                  <span>Subtotal dos novos itens</span>
                  <span>R$ {cartTotal.toFixed(2)}</span>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button onClick={handleConfirm} disabled={cart.length === 0}>
                Confirmar {cartCount > 0 ? `${cartCount} ${cartCount === 1 ? "item" : "itens"}` : ""}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
