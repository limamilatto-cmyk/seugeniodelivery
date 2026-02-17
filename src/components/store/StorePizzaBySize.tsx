import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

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
}

interface PizzaSize {
  id: string;
  name: string;
  sort_order: number;
}

interface ProductPrice {
  product_id: string;
  size_id: string;
  price: number;
}

interface StorePizzaBySizeProps {
  products: ProductData[];
  storeId: string;
  categoryId?: string | null;
  onSelectProduct: (product: ProductData) => void;
  disabled?: boolean;
}

export function StorePizzaBySize({ products, storeId, categoryId, onSelectProduct, disabled }: StorePizzaBySizeProps) {
  const [sizes, setSizes] = useState<PizzaSize[]>([]);
  const [prices, setPrices] = useState<ProductPrice[]>([]);
  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSizesAndPrices = async () => {
      setLoading(true);
      const query = supabase
          .from("store_pizza_sizes")
          .select("id, name, sort_order, category_id")
          .eq("store_id", storeId)
          .eq("is_active", true)
          .order("sort_order");
        
        if (categoryId) {
          query.eq("category_id", categoryId);
        }

        const [{ data: sizesData }, { data: pricesData }] = await Promise.all([
          query,
        supabase
          .from("store_product_prices")
          .select("product_id, size_id, price")
          .eq("store_id", storeId),
      ]);

      const s = (sizesData || []) as PizzaSize[];
      setSizes(s);
      setPrices((pricesData || []) as ProductPrice[]);
      if (s.length > 0) setSelectedSizeId(s[0].id);
      setLoading(false);
    };

    fetchSizesAndPrices();
  }, [storeId]);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="h-6 w-6 animate-spin rounded-full border-3 border-primary border-t-transparent" />
      </div>
    );
  }

  if (sizes.length === 0) return null;

  const priceMap = new Map<string, number>();
  prices.forEach((p) => priceMap.set(`${p.product_id}__${p.size_id}`, p.price));

  const getPrice = (productId: string, sizeId: string) => {
    return priceMap.get(`${productId}__${sizeId}`) || 0;
  };

  // Filter products that have a price for the selected size
  const productsWithPrice = selectedSizeId
    ? products.filter((p) => getPrice(p.id, selectedSizeId) > 0)
    : [];

  return (
    <div className="space-y-4">
      {/* Size selector tabs */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide">
        {sizes.map((size) => (
          <button
            key={size.id}
            onClick={() => setSelectedSizeId(size.id)}
            className={`shrink-0 rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
              selectedSizeId === size.id
                ? "bg-primary text-primary-foreground shadow-md"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
          >
            {size.name}
          </button>
        ))}
      </div>

      {/* Products for selected size */}
      {productsWithPrice.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-muted-foreground">Nenhum sabor disponível neste tamanho.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {productsWithPrice.map((product) => {
            const price = selectedSizeId ? getPrice(product.id, selectedSizeId) : 0;
            return (
              <button
                key={product.id}
                onClick={() => !disabled && onSelectProduct(product)}
                disabled={disabled}
                className={`group flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left transition-all ${
                  disabled ? "opacity-60 cursor-not-allowed" : "hover:shadow-md hover:border-primary/30"
                }`}
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-muted">
                  {product.image_url ? (
                    <img src={product.image_url} alt={product.name} className="h-full w-full rounded-lg object-cover" />
                  ) : (
                    <span className="text-xl">{product.emoji || "🍕"}</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground truncate">{product.name}</h3>
                  {product.description && (
                    <p className="text-xs text-muted-foreground line-clamp-1">{product.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold text-foreground">
                    R$ {price.toFixed(2)}
                  </span>
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform group-hover:scale-110">
                    <Plus className="h-4 w-4" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
