import { useState, useEffect } from "react";
import { X, Plus, Minus, ShoppingCart, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import placeholderAsset from "@/assets/produto-placeholder.jpeg.asset.json";
const genioMascote = placeholderAsset.url;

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
  preSelectedSize?: PizzaSize;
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

  // Grupos de complementos (persistidos localmente pelo admin)
  const [addonGroupMap, setAddonGroupMap] = useState<Record<string, string>>({});
  const [addonGroupOrder, setAddonGroupOrder] = useState<string[]>([]);
  const [addonGroupLimits, setAddonGroupLimits] = useState<Record<string, { min: number; max: number }>>({});

  useEffect(() => {
    try {
      const map = JSON.parse(localStorage.getItem(`addon_groups_${product.id}`) || "{}");
      const order = JSON.parse(localStorage.getItem(`addon_group_order_${product.id}`) || "[]");
      const limits = JSON.parse(localStorage.getItem(`addon_group_limits_${product.id}`) || "{}");
      setAddonGroupMap(map && typeof map === "object" ? map : {});
      setAddonGroupOrder(Array.isArray(order) ? order : []);
      setAddonGroupLimits(limits && typeof limits === "object" ? limits : {});
    } catch {
      setAddonGroupMap({});
      setAddonGroupOrder([]);
      setAddonGroupLimits({});
    }
  }, [product.id]);

  // Half-and-half pizza state
  const [maxFlavors, setMaxFlavors] = useState(1);
  const [flavorMode, setFlavorMode] = useState(1);
  const [selectedFlavors, setSelectedFlavors] = useState<ProductData[]>([]);

  // Pizza sizes state
  const [pizzaSizes, setPizzaSizes] = useState<PizzaSize[]>([]);
  const [selectedSize, setSelectedSize] = useState<PizzaSize | null>(null);
  const [categoryAddons, setCategoryAddons] = useState<CategoryAddon[]>([]);
  const [selectedCategoryAddons, setSelectedCategoryAddons] = useState<Record<string, boolean>>({});
  const [sizeCatFlavorsMap, setSizeCatFlavorsMap] = useState<Map<string, number>>(new Map());
  const [allProductPricesMap, setAllProductPricesMap] = useState<Map<string, number>>(new Map());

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
        const [{ data: sizesData }, { data: scfData }] = await Promise.all([
          supabase
            .from("store_pizza_sizes")
            .select("id, name, max_flavors")
            .eq("store_id", storeId)
            .eq("is_active", true)
            .order("sort_order"),
          supabase
            .from("store_pizza_size_category_flavors")
            .select("size_id, category_id, max_flavors")
            .eq("store_id", storeId),
        ]);

        // Build size-category flavors map: "sizeId__catId" -> max_flavors
        const scfMap = new Map<string, number>();
        (scfData || []).forEach((row: any) => {
          scfMap.set(`${row.size_id}__${row.category_id}`, row.max_flavors);
        });
        setSizeCatFlavorsMap(scfMap);

        if (sizesData && sizesData.length > 0) {
          // Fetch prices for ALL pizza products (to support cross-category mixing)
          const { data: pricesData } = await supabase
            .from("store_product_prices")
            .select("product_id, size_id, price")
            .eq("store_id", storeId);

          const allPrices = new Map<string, number>();
          const productPriceMap = new Map<string, number>();
          (pricesData || []).forEach((p: any) => {
            allPrices.set(`${p.product_id}__${p.size_id}`, p.price);
            if (p.product_id === product.id) {
              productPriceMap.set(p.size_id, p.price);
            }
          });
          setAllProductPricesMap(allPrices);

          const mappedSizes: PizzaSize[] = (sizesData || [])
            .map((s: any) => ({
              id: s.id,
              name: s.name,
              price: productPriceMap.get(s.id) || product.price,
              defaultMaxFlavors: s.max_flavors || 1,
            }))
            .filter((s: PizzaSize) => s.price > 0);

          setPizzaSizes(mappedSizes);
          if (mappedSizes.length > 0) {
            const initialSize = product.preSelectedSize 
              ? mappedSizes.find(s => s.id === product.preSelectedSize?.id) || mappedSizes[0]
              : mappedSizes[0];
            
            setSelectedSize(initialSize);
            // Set initial max flavors
            const catId = product.category_id;
            const catMax = catId ? scfMap.get(`${initialSize.id}__${catId}`) : undefined;
            const mf = catMax ?? (initialSize as any).defaultMaxFlavors ?? 1;
            setMaxFlavors(mf);
            setFlavorMode(1);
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
    const groupName = addonGroupMap[addon.id] || "Complementos";
    const limit = addonGroupLimits[groupName] || { min: 0, max: 0 };
    setSelectedAddons((prev) => {
      // Deselecionar
      if (prev[addon.id]) {
        const next = { ...prev };
        delete next[addon.id];
        return next;
      }
      // IDs do mesmo grupo já selecionados
      const sameGroupIds = addons
        .filter((a) => (addonGroupMap[a.id] || "Complementos") === groupName)
        .map((a) => a.id);
      const selectedInGroup = sameGroupIds.filter((id) => prev[id]);
      // Max = 1 → comportamento de rádio: substitui a seleção anterior
      if (limit.max === 1) {
        const next = { ...prev };
        selectedInGroup.forEach((id) => delete next[id]);
        next[addon.id] = 1;
        return next;
      }
      // Bloqueia se atingiu o máximo do grupo
      if (limit.max > 0 && selectedInGroup.length >= limit.max) {
        return prev;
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

    // Use first extra flavor as secondFlavor for cart compatibility
    const firstExtra = selectedFlavors.length > 0 ? selectedFlavors[0] : null;
    const sf: SecondFlavor | undefined =
      flavorMode > 1 && firstExtra
        ? { id: firstExtra.id, name: firstExtra.name, price: firstExtra.price, emoji: firstExtra.emoji }
        : undefined;

    onAddToCart(product, selected, qty, sf, selectedSize || undefined);
    onClose();
  };

  // Update max flavors when size changes
  const handleSizeSelect = (size: PizzaSize) => {
    setSelectedSize(size);
    const catId = product.category_id;
    const catMax = catId ? sizeCatFlavorsMap.get(`${size.id}__${catId}`) : undefined;
    const mf = catMax ?? (size as any).defaultMaxFlavors ?? 1;
    setMaxFlavors(mf);
    // Reset flavor mode if current exceeds new max
    if (flavorMode > mf) {
      setFlavorMode(1);
      setSelectedFlavors([]);
    }
  };

  // Price calculation
  const sizePrice = selectedSize ? selectedSize.price : product.price;
  // Get size-specific prices for selected flavors
  const getFlavorSizePrice = (f: ProductData) => {
    if (selectedSize) {
      const sizeSpecificPrice = allProductPricesMap.get(`${f.id}__${selectedSize.id}`);
      if (sizeSpecificPrice && sizeSpecificPrice > 0) return sizeSpecificPrice;
    }
    return f.price;
  };
  const allFlavorPrices = [sizePrice, ...selectedFlavors.map(getFlavorSizePrice)];
  const basePrice = flavorMode > 1 && selectedFlavors.length > 0
    ? Math.max(...allFlavorPrices)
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
            {(!product.emoji || product.emoji === "🍽️" || product.emoji === "🍽") ? (
              <img src={genioMascote} alt="" className="h-24 w-24 object-contain" />
            ) : (
              <span className="text-5xl">{product.emoji}</span>
            )}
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
                    onClick={() => handleSizeSelect(size)}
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

          {/* Flavor mode selector */}
          {showHalfOption && maxFlavors > 1 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Quantos sabores?</h3>
              <div className="flex gap-2">
                {Array.from({ length: maxFlavors }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    onClick={() => {
                      setFlavorMode(n);
                      if (n === 1) setSelectedFlavors([]);
                      else setSelectedFlavors((prev) => prev.slice(0, n - 1));
                    }}
                    className={`flex-1 rounded-xl border-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                      flavorMode === n
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:border-primary/30"
                    }`}
                  >
                    🍕 {n} {n === 1 ? "Sabor" : "Sabores"}
                  </button>
                ))}
              </div>

              {flavorMode > 1 && (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Escolha {flavorMode - 1 === 1 ? "o outro sabor" : `mais ${flavorMode - 1} sabores`}. Será cobrado o valor da pizza mais cara.
                  </p>
                  <div className="max-h-48 overflow-y-auto space-y-1 rounded-xl border p-2">
                    {(() => {
                      // Group other pizzas by category
                      const grouped = new Map<string, ProductData[]>();
                      otherPizzas.forEach((pizza) => {
                        const catName = pizza.category_name || "Outros";
                        if (!grouped.has(catName)) grouped.set(catName, []);
                        grouped.get(catName)!.push(pizza);
                      });
                      return Array.from(grouped.entries()).map(([catName, pizzas]) => (
                        <div key={catName}>
                          {grouped.size > 1 && (
                            <div className="px-2 pt-1.5 pb-0.5">
                              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{catName}</span>
                            </div>
                          )}
                          {pizzas.map((pizza) => {
                            const isSelected = selectedFlavors.some((f) => f.id === pizza.id);
                            const canSelectMore = selectedFlavors.length < flavorMode - 1;
                            return (
                              <button
                                key={pizza.id}
                                onClick={() => {
                                  if (isSelected) {
                                    setSelectedFlavors((prev) => prev.filter((f) => f.id !== pizza.id));
                                  } else if (canSelectMore) {
                                    setSelectedFlavors((prev) => [...prev, pizza]);
                                  }
                                }}
                                disabled={!isSelected && !canSelectMore}
                                className={`flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors ${
                                  isSelected
                                    ? "bg-primary/10 border border-primary"
                                    : !canSelectMore
                                    ? "opacity-40 border border-transparent cursor-not-allowed"
                                    : "hover:bg-muted border border-transparent"
                                }`}
                              >
                                <span className="text-lg shrink-0">{pizza.emoji || "🍕"}</span>
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm font-medium text-foreground truncate">{pizza.name}</div>
                                  <div className="text-xs text-muted-foreground">R$ {getFlavorSizePrice(pizza).toFixed(2)}</div>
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
                      ));
                    })()}
                  </div>

                  {selectedFlavors.length > 0 && (
                    <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/20 p-2.5">
                      <span className="text-sm">🍕</span>
                      <span className="text-xs text-foreground font-medium">
                        {[product.name, ...selectedFlavors.map((f) => f.name)].join(" + ")}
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
            (() => {
              const grouped = new Map<string, Addon[]>();
              addons.forEach((a) => {
                const g = addonGroupMap[a.id] || "Complementos";
                if (!grouped.has(g)) grouped.set(g, []);
                grouped.get(g)!.push(a);
              });
              const ordered = [
                ...addonGroupOrder.filter((g) => grouped.has(g)),
                ...Array.from(grouped.keys()).filter((g) => !addonGroupOrder.includes(g)),
              ];
              return (
                <div className="space-y-4">
                  {ordered.map((groupName) => (
                    <div key={groupName} className="space-y-2">
                      <h3 className="text-sm font-semibold text-foreground">{groupName}</h3>
                      {grouped.get(groupName)!.map((addon) => {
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
                  ))}
                </div>
              );
            })()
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
            disabled={flavorMode > 1 && selectedFlavors.length < flavorMode - 1}
          >
            <ShoppingCart className="mr-2 h-5 w-5" />
            Adicionar • R$ {total.toFixed(2)}
          </Button>
        </div>
      </div>
    </div>
  );
}
