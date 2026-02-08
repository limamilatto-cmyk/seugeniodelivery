import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export interface CurrentStore {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  phone: string | null;
  address: string | null;
  opening_hours: string | null;
  delivery_active: boolean;
  pickup_active: boolean;
  min_order: number;
  estimated_prep_time: string | null;
  is_active: boolean;
}

export function useCurrentStore() {
  const { user } = useAuth();
  const [store, setStore] = useState<CurrentStore | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasStore, setHasStore] = useState<boolean | null>(null);

  useEffect(() => {
    if (!user) {
      setStore(null);
      setHasStore(null);
      setLoading(false);
      return;
    }

    const fetchStore = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (error) {
        console.error("Error fetching store:", error);
        setHasStore(false);
      } else if (data) {
        setStore(data as CurrentStore);
        setHasStore(true);
      } else {
        setHasStore(false);
      }
      setLoading(false);
    };

    fetchStore();
  }, [user]);

  const refetch = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("stores")
      .select("*")
      .eq("owner_id", user.id)
      .maybeSingle();
    if (data) {
      setStore(data as CurrentStore);
      setHasStore(true);
    }
  };

  return { store, loading, hasStore, refetch };
}
