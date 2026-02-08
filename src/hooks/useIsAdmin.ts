import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export function useIsAdmin() {
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkedUserId, setCheckedUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      setCheckedUserId(null);
      return;
    }

    let cancelled = false;

    const checkAdmin = async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (!cancelled) {
        setIsAdmin(!!data && !error);
        setCheckedUserId(user.id);
      }
    };

    checkAdmin();

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Derive loading synchronously: loading if auth is loading OR user exists but admin check hasn't completed for this user
  const loading = authLoading || (!!user && checkedUserId !== user.id);

  return { isAdmin, loading };
}
