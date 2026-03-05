import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export interface CurrentStore {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  phone: string | null;
  address: string | null;
  opening_hours: string | null;
  delivery_active: boolean;
  pickup_active: boolean;
  min_order: number;
  estimated_prep_time: string | null;
  is_active: boolean;
  printer_name: string | null;
  auto_print: boolean;
  printer_paper_width: number;
  printer_copies: number;
  printer_footer: string;
  menu_layout: string;
  menu_color: string;
  menu_font: string;
  menu_border_radius: string;
  menu_button_style: string;
}

const OVERRIDE_KEY = "admin_store_override";

export function useCurrentStore() {
  const { user } = useAuth();
  const [store, setStore] = useState<CurrentStore | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasStore, setHasStore] = useState<boolean | null>(null);
  const [isOverride, setIsOverride] = useState(false);

  const userIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user) {
      setStore(null);
      setHasStore(null);
      setLoading(false);
      userIdRef.current = null;
      return;
    }

    // Skip refetch if user id hasn't changed (token refresh)
    if (userIdRef.current === user.id && store) {
      return;
    }
    userIdRef.current = user.id;

    const fetchStore = async () => {
      // Only show loading spinner on first load, not on refetches
      if (!store) setLoading(true);

      // Check if there's an admin override
      const overrideId = localStorage.getItem(OVERRIDE_KEY);

      if (overrideId) {
        const { data, error } = await supabase
          .from("stores")
          .select("*")
          .eq("id", overrideId)
          .maybeSingle();

        if (data && !error) {
          setStore(data as CurrentStore);
          setHasStore(true);
          setIsOverride(true);
          setLoading(false);
          return;
        }
        // If override store not found, clear it and fall through
        localStorage.removeItem(OVERRIDE_KEY);
      }

      setIsOverride(false);
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("owner_id", user.id)
        .order("created_at", { ascending: true })
        .limit(1)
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
    const overrideId = localStorage.getItem(OVERRIDE_KEY);
    const query = overrideId
      ? supabase.from("stores").select("*").eq("id", overrideId).maybeSingle()
      : supabase.from("stores").select("*").eq("owner_id", user.id).maybeSingle();

    const { data } = await query;
    if (data) {
      setStore(data as CurrentStore);
      setHasStore(true);
      setIsOverride(!!overrideId);
    }
  };

  const clearOverride = () => {
    localStorage.removeItem(OVERRIDE_KEY);
    setIsOverride(false);
    // Reload to pick up the user's own store
    window.location.reload();
  };

  return { store, loading, hasStore, refetch, isOverride, clearOverride };
}
