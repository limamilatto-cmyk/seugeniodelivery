import { useState, useEffect } from "react";
import { X, Plus, Minus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";

interface ProductData {
  id: string;
  name: string;
  description: string | null;
  price: number;
  emoji: string | null;
  image_url: string | null;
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

interface StoreProductModalProps {
  product: ProductData;
  onClose: () => void;
  onAddToCart: (product: ProductData, addons: SelectedAddon[], qty: number) => void;
}

export function StoreProductModal({ product, onClose, onAddToCart }: StoreProductModalProps) {
  const [addons, setAddons] = useState<Addon[]>([]);
  const [selectedAddons, setSelectedAddons] = useState<Record<string, number>>({});
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAddons = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("store_product_addons")
        .select("id, name, price, is_charged, max_items")
        .eq("product_id", product.id)
        .eq("is_active", true)
        .order("created_at");

      setAddons(data || []);
      setLoading(false);
    };

    fetchAddons();
  }, [product.id]);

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

  const handleAdd = () => {
    const selected: SelectedAddon[] = addons
      .filter((a) => selectedAddons[a.id])
      .map((a) => ({
        id: a.id,
        name: a.name,
        price: a.is_charged ? a.price : 0,
        qty: selectedAddons[a.id],
      }));

    onAddToCart(product, selected, qty);
    onClose();
  };

  const addonsTotal = addons
    .filter((a) => selectedAddons[a.id])
    .reduce((sum, a) => sum + (a.is_charged ? a.price * (selectedAddons[a.id] || 0) : 0), 0);

  const unitTotal = product.price + addonsTotal;
  const total = unitTotal * qty;

  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-foreground/30 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-t-3xl bg-background shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image */}
        {product.image_url ? (
          <div className="relative h-48 w-full overflow-hidden rounded-t-3xl sm:rounded-t-3xl">
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover"
            />
            <button
              onClick={onClose}
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm text-foreground hover:bg-background"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="relative flex h-32 w-full items-center justify-center rounded-t-3xl bg-muted sm:rounded-t-3xl">
            <span className="text-5xl">{product.emoji || "🍽️"}</span>
            <button
              onClick={onClose}
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm text-foreground hover:bg-background"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="p-5 space-y-4">
          {/* Name & Description */}
          <div>
            <h2 className="text-lg font-bold text-foreground">{product.name}</h2>
            {product.description && (
              <p className="mt-1 text-sm text-muted-foreground">{product.description}</p>
            )}
            <span className="mt-2 inline-block text-base font-bold text-foreground">
              R$ {product.price.toFixed(2)}
            </span>
          </div>

          {/* Addons */}
          {loading ? (
            <div className="flex justify-center py-4">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : addons.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-foreground">Adicionais</h3>
              {addons.map((addon) => {
                const isSelected = !!selectedAddons[addon.id];
                const addonQty = selectedAddons[addon.id] || 0;
                const showQtyControls = isSelected && addon.max_items !== 1;

                return (
                  <div
                    key={addon.id}
                    className={`flex items-center justify-between rounded-xl border p-3 transition-colors cursor-pointer ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/30"
                    }`}
                    onClick={() => !showQtyControls && toggleAddon(addon)}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{addon.name}</span>
                        {addon.max_items > 0 && (
                          <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
                            máx. {addon.max_items}
                          </span>
                        )}
                      </div>
                      {addon.is_charged && addon.price > 0 && (
                        <span className="text-xs text-muted-foreground">
                          + R$ {addon.price.toFixed(2)}
                        </span>
                      )}
                      {!addon.is_charged && (
                        <span className="text-xs text-primary font-medium">Grátis</span>
                      )}
                    </div>

                    {showQtyControls ? (
                      <div className="flex items-center gap-2">
                        <button
                          className="flex h-7 w-7 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateAddonQty(addon.id, -1, addon.max_items);
                          }}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-5 text-center text-sm font-semibold">{addonQty}</span>
                        <button
                          className="flex h-7 w-7 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateAddonQty(addon.id, 1, addon.max_items);
                          }}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded-md border-2 transition-colors ${
                          isSelected
                            ? "border-primary bg-primary"
                            : "border-muted-foreground/30"
                        }`}
                      >
                        {isSelected && (
                          <svg className="h-3 w-3 text-primary-foreground" viewBox="0 0 12 12" fill="none">
                            <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}

          {/* Quantity */}
          <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3">
            <span className="text-sm font-medium text-foreground">Quantidade</span>
            <div className="flex items-center gap-3">
              <button
                className="flex h-8 w-8 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted disabled:opacity-40"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1}
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-6 text-center text-base font-bold">{qty}</span>
              <button
                className="flex h-8 w-8 items-center justify-center rounded-full border text-muted-foreground hover:bg-muted"
                onClick={() => setQty((q) => q + 1)}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Add button */}
          <Button
            className="w-full h-12 rounded-2xl text-base font-semibold"
            onClick={handleAdd}
          >
            <ShoppingCart className="mr-2 h-5 w-5" />
            Adicionar • R$ {total.toFixed(2)}
          </Button>
        </div>
      </div>
    </div>
  );
}
