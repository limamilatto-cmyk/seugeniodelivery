import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentStore } from "@/hooks/useCurrentStore";

export interface LowStockIngredient {
  id: string;
  name: string;
  emoji: string;
  unit: string;
  stock_quantity: number;
  min_stock: number;
}

export function useLowStockIngredients() {
  const { store } = useCurrentStore();
  const [items, setItems] = useState<LowStockIngredient[]>([]);

  const fetch = async () => {
    if (!store) return;
    const { data } = await supabase
      .from("store_ingredients")
      .select("id, name, emoji, unit, stock_quantity, min_stock")
      .eq("store_id", store.id)
      .eq("is_active", true);

    if (!data) return;
    const low = data
      .map((d: any) => ({
        id: d.id,
        name: d.name,
        emoji: d.emoji || "🥫",
        unit: d.unit,
        stock_quantity: Number(d.stock_quantity),
        min_stock: Number(d.min_stock),
      }))
      .filter((i) => i.min_stock > 0 && i.stock_quantity <= i.min_stock);
    setItems(low);
  };

  useEffect(() => {
    fetch();
    // Poll every 60s
    const interval = setInterval(fetch, 60_000);
    return () => clearInterval(interval);
  }, [store?.id]);

  const outOfStock = items.filter((i) => i.stock_quantity <= 0);
  const lowStock = items.filter((i) => i.stock_quantity > 0);

  return { items, count: items.length, outOfStock, lowStock, refetch: fetch };
}
