import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentStore } from "@/hooks/useCurrentStore";

export function useNewOrdersCount() {
  const { store } = useCurrentStore();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!store?.id) return;

    const fetchCount = async () => {
      const { count: newCount, error } = await supabase
        .from("store_orders")
        .select("*", { count: "exact", head: true })
        .eq("store_id", store.id)
        .eq("status", "novo");

      if (!error && newCount !== null) {
        setCount(newCount);
      }
    };

    fetchCount();

    const channel = supabase
      .channel("sidebar-new-orders")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "store_orders",
          filter: `store_id=eq.${store.id}`,
        },
        () => {
          fetchCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [store?.id]);

  return count;
}
