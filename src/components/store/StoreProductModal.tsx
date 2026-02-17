import { useState, useEffect } from "react";
import { X, Plus, Minus, ShoppingCart, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

interface PizzaSize {
  id: string;
  name: string;
  price: number;
}

interface ProductData {
  id: string;
  name: string;
  description: string | null;
  price: number;
  emoji: string | null;
  image_url: string | null;
  category_name?: string | null;
  category_id?: string | null;
  store_id?: string;
}

interface Addon {
  id: string;
  name: string;
  price: number;
  is_charged: boolean;
  max_items: number;
}

export interface SelectedAddon {
  id: string;
  name: string;
  price: number;
  qty: number;
}

export interface SecondFlavor {
  id: string;
  name: string;
  price: number;
  emoji: string | null;
}

interface CategoryAddon {
  id: string;
  name: string;
  price: number;
}

interface StoreProductModalProps {
  product: ProductData;
  sameCategoryProducts?: ProductData[];
  isPizzaCategory?: boolean;
  storeId?: string;
  onClose: () => void;
  onAddToCart: (product: ProductData, addons: SelectedAddon[], qty: number, secondFlavor?: SecondFlavor, selectedSize?: PizzaSize) => void;
}

export function StoreProductModal({ product, sameCategoryProducts, isPizzaCategory, storeId, onClose, onAddToCart }: StoreProductModalProps) {
  const [addons, setAddons] = useState<Addon[]>([]);
  const [selectedAddons, setSelectedAddons] = useState<Record<string, number>>({});
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  // Half-and-half pizza state
  const [flavorMode, setFlavorMode] = useState<1 | 2>(1);
  const [secondFlavor, setSecondFlavor] = useState<ProductData | null>(null);

  // Pizza sizes state
  const [pizzaSizes, setPizzaSizes] = useState<PizzaSize[]>([]);
  const [selectedSize, setSelectedSize] = useState<PizzaSize | null>(null);
  const [categoryAddons, setCategoryAddons] = useState<CategoryAddon[]>([]);
  const [selectedCategoryAddons, setSelectedCategoryAddons] = useState<Record<string, boolean>>({});

  const otherPizzas = (sameCategoryProducts || []).filter((p) => p.id !== product.id);
  const showHalfOption = isPizzaCategory && otherPizzas.length > 0;

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);

      // Fetch addons
      const { data: addonsData } = await supabase
        .from("store_product_addons")
        .select("id, name, price, is_charged, max_items")
        .eq("product_id", product.id)
        .eq("is_active", true)
        .order("created_at");

      setAddons(addonsData || []);

      // Fetch pizza sizes if this is a pizza category
      if (isPizzaCategory && storeId) {
        const sizeQuery = supabase
          .from("store_pizza_sizes")
          .select("id, name, category_id")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("sort_order");
        
        if (product.category_id) {
          sizeQuery.eq("category_id", product.category_id);
        }

        const { data: sizesData } = await sizeQuery;

        if (sizesData && sizesData.length > 0) {
          // Fetch prices for this product
          const { data: pricesData } = await supabase
            .from("store_product_prices")
            .select("size_id, price")
            .eq("product_id", product.id);

          const priceMap = new Map<string, number>();
          (pricesData || []).forEach((p: any) => priceMap.set(p.size_id, p.price));

          const mappedSizes: PizzaSize[] = (sizesData || [])
            .map((s: any) => ({
              id: s.id,
              name: s.name,
              price: priceMap.get(s.id) || product.price,
            }))
            .filter((s: PizzaSize) => s.price > 0);

          setPizzaSizes(mappedSizes);
          if (mappedSizes.length > 0) {
            setSelectedSize(mappedSizes[0]);
          }
        }
      }

      // Fetch category-level addons (bordas) for pizza categories
      if (isPizzaCategory && storeId && product.category_name) {
        // We need category_id – derive from store_id
        const { data: catData } = await supabase
          .from("store_category_addons")
          .select("id, name, price, category_id")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("sort_order");

        // Filter to matching category by checking product's category
        // We'll use a simpler approach: fetch all and we show them all for pizza categories
        setCategoryAddons((catData || []) as CategoryAddon[]);
      }

      setLoading(false);
    };

    fetchData();
  }, [product.id, isPizzaCategory, storeId]);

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

    // Add category addons (bordas)
    categoryAddons
      .filter((ca) => selectedCategoryAddons[ca.id])
      .forEach((ca) => {
        selected.push({ id: ca.id, name: ca.name, price: ca.price, qty: 1 });
      });

    const sf: SecondFlavor | undefined =
      flavorMode === 2 && secondFlavor
        ? { id: secondFlavor.id, name: secondFlavor.name, price: secondFlavor.price, emoji: secondFlavor.emoji }
        : undefined;

    onAddToCart(product, selected, qty, sf, selectedSize || undefined);
    onClose();
  };

  // Price calculation
  const sizePrice = selectedSize ? selectedSize.price : product.price;
  const basePrice =
    flavorMode === 2 && secondFlavor
      ? Math.max(sizePrice, secondFlavor.price)
      : sizePrice;

  const addonsTotal = addons
    .filter((a) => selectedAddons[a.id])
    .reduce((sum, a) => sum + (a.is_charged ? a.price * (selectedAddons[a.id] || 0) : 0), 0);

  const categoryAddonsTotal = categoryAddons
    .filter((ca) => selectedCategoryAddons[ca.id])
    .reduce((sum, ca) => sum + ca.price, 0);

  const unitTotal = basePrice + addonsTotal + categoryAddonsTotal;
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
            {pizzaSizes.length === 0 && (
              <span className="mt-2 inline-block text-base font-bold text-foreground">
                R$ {product.price.toFixed(2)}
              </span>
            )}
          </div>

          {/* Pizza sizes selector */}
          {pizzaSizes.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-foreground">Escolha o tamanho</h3>
              <div className="flex gap-2 flex-wrap">
                {pizzaSizes.map((size) => (
                  <button
                    key={size.id}
                    onClick={() => setSelectedSize(size)}
                    className={`flex-1 min-w-[100px] rounded-xl border-2 px-3 py-2.5 text-center transition-colors ${
                      selectedSize?.id === size.id
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:border-primary/30"
                    }`}
                  >
                    <div className="text-sm font-medium">{size.name}</div>
                    <div className="text-xs font-bold">R$ {size.price.toFixed(2)}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Half-and-half pizza option */}
          {showHalfOption && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Quantos sabores?</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setFlavorMode(1);
                    setSecondFlavor(null);
                  }}
                  className={`flex-1 rounded-xl border-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                    flavorMode === 1
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/30"
                  }`}
                >
                  🍕 1 Sabor
                </button>
                <button
                  onClick={() => setFlavorMode(2)}
                  className={`flex-1 rounded-xl border-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                    flavorMode === 2
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/30"
                  }`}
                >
                  🍕 2 Sabores
                </button>
              </div>

              {flavorMode === 2 && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Escolha o 2º sabor. Será cobrado o valor da pizza mais cara.
                  </p>
                  <div className="max-h-48 overflow-y-auto space-y-1.5 rounded-xl border p-2">
                    {otherPizzas.map((pizza) => {
                      const isSelected = secondFlavor?.id === pizza.id;
                      return (
                        <button
                          key={pizza.id}
                          onClick={() => setSecondFlavor(pizza)}
                          className={`flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors ${
                            isSelected
                              ? "bg-primary/10 border border-primary"
                              : "hover:bg-muted border border-transparent"
                          }`}
                        >
                          <span className="text-lg shrink-0">{pizza.emoji || "🍕"}</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium text-foreground truncate">{pizza.name}</div>
                            <div className="text-xs text-muted-foreground">R$ {pizza.price.toFixed(2)}</div>
                          </div>
                          {isSelected && (
                            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary shrink-0">
                              <Check className="h-3 w-3 text-primary-foreground" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {secondFlavor && (
                    <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/20 p-2.5">
                      <span className="text-sm">🍕</span>
                      <span className="text-xs text-foreground font-medium">
                        ½ {product.name} + ½ {secondFlavor.name}
                      </span>
                      <span className="ml-auto text-xs font-bold text-foreground">
                        R$ {basePrice.toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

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

          {/* Category addons (Bordas) */}
          {categoryAddons.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-foreground">Borda</h3>
              {categoryAddons.map((ca) => {
                const isSelected = !!selectedCategoryAddons[ca.id];
                return (
                  <div
                    key={ca.id}
                    className={`flex items-center justify-between rounded-xl border p-3 transition-colors cursor-pointer ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/30"
                    }`}
                    onClick={() =>
                      setSelectedCategoryAddons((prev) => ({
                        ...prev,
                        [ca.id]: !prev[ca.id],
                      }))
                    }
                  >
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-foreground">{ca.name}</span>
                      {ca.price > 0 && (
                        <div className="text-xs text-muted-foreground">
                          + R$ {ca.price.toFixed(2)}
                        </div>
                      )}
                    </div>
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
                  </div>
                );
              })}
            </div>
          )}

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
            disabled={flavorMode === 2 && !secondFlavor}
          >
            <ShoppingCart className="mr-2 h-5 w-5" />
            Adicionar • R$ {total.toFixed(2)}
          </Button>
        </div>
      </div>
    </div>
  );
}
