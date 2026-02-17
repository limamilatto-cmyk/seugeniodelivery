import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentStore } from "@/hooks/useCurrentStore";

export function usePendingTableCalls() {
  const { store } = useCurrentStore();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!store?.id) return;

    const fetchCount = async () => {
      const { count: c, error } = await supabase
        .from("table_calls" as any)
        .select("*", { count: "exact", head: true })
        .eq("store_id", store.id)
        .eq("status", "pending");

      if (!error && c !== null) setCount(c);
    };

    fetchCount();

    const channel = supabase
      .channel("sidebar-table-calls")
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "table_calls",
        filter: `store_id=eq.${store.id}`,
      }, () => fetchCount())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [store?.id]);

  return count;
}
