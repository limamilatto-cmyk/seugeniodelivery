import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentStore } from "@/hooks/useCurrentStore";
import { useToast } from "@/hooks/use-toast";

export interface PaymentMethodRow {
  id: string;
  store_id: string;
  method: string;
  name: string;
  icon: string;
  enabled: boolean;
  fee: number;
  sort_order: number;
}

export function usePaymentMethods() {
  const { store } = useCurrentStore();
  const { toast } = useToast();
  const [methods, setMethods] = useState<PaymentMethodRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMethods = useCallback(async () => {
    if (!store) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("store_payment_methods")
      .select("*")
      .eq("store_id", store.id)
      .order("sort_order");

    if (error) {
      console.error("Error fetching payment methods:", error);
      toast({ title: "Erro ao carregar métodos de pagamento", variant: "destructive" });
    } else {
      setMethods(data as PaymentMethodRow[]);
    }
    setLoading(false);
  }, [store, toast]);

  useEffect(() => {
    fetchMethods();
  }, [fetchMethods]);

  const toggleMethod = useCallback(
    async (id: string, currentEnabled: boolean) => {
      const { error } = await supabase
        .from("store_payment_methods")
        .update({ enabled: !currentEnabled })
        .eq("id", id);

      if (error) {
        toast({ title: "Erro ao atualizar", variant: "destructive" });
      } else {
        setMethods((prev) =>
          prev.map((m) => (m.id === id ? { ...m, enabled: !currentEnabled } : m))
        );
      }
    },
    [toast]
  );

  const updateFee = useCallback(
    async (id: string, fee: number) => {
      // Optimistic update
      setMethods((prev) => prev.map((m) => (m.id === id ? { ...m, fee } : m)));

      const { error } = await supabase
        .from("store_payment_methods")
        .update({ fee })
        .eq("id", id);

      if (error) {
        toast({ title: "Erro ao atualizar taxa", variant: "destructive" });
        fetchMethods(); // revert
      }
    },
    [toast, fetchMethods]
  );

  const addMethod = useCallback(
    async (method: string, name: string, icon: string) => {
      if (!store) return;
      const nextOrder = methods.length;
      const { data, error } = await supabase
        .from("store_payment_methods")
        .insert({
          store_id: store.id,
          method,
          name,
          icon,
          sort_order: nextOrder,
        })
        .select()
        .single();

      if (error) {
        toast({
          title: "Erro ao adicionar",
          description: error.message.includes("duplicate")
            ? "Este método já existe"
            : error.message,
          variant: "destructive",
        });
      } else {
        setMethods((prev) => [...prev, data as PaymentMethodRow]);
        toast({ title: "Método adicionado com sucesso" });
      }
    },
    [store, methods.length, toast]
  );

  const removeMethod = useCallback(
    async (id: string) => {
      const { error } = await supabase
        .from("store_payment_methods")
        .delete()
        .eq("id", id);

      if (error) {
        toast({ title: "Erro ao remover", variant: "destructive" });
      } else {
        setMethods((prev) => prev.filter((m) => m.id !== id));
        toast({ title: "Método removido" });
      }
    },
    [toast]
  );

  return { methods, loading, toggleMethod, updateFee, addMethod, removeMethod, refetch: fetchMethods };
}
