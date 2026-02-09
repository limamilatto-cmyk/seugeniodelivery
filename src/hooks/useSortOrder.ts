import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type SortableTable = "store_categories" | "store_products";

export function useSortOrder(table: SortableTable) {
  const { toast } = useToast();

  const updateSortOrder = useCallback(
    async (items: { id: string }[]) => {
      const updates = items.map((item, index) => ({
        id: item.id,
        sort_order: index,
      }));

      // Update each item's sort_order
      const promises = updates.map(({ id, sort_order }) =>
        supabase.from(table).update({ sort_order }).eq("id", id)
      );

      const results = await Promise.all(promises);
      const hasError = results.some((r) => r.error);

      if (hasError) {
        toast({
          title: "Erro ao reordenar",
          description: "Não foi possível salvar a nova ordem.",
          variant: "destructive",
        });
        return false;
      }
      return true;
    },
    [table, toast]
  );

  return { updateSortOrder };
}
