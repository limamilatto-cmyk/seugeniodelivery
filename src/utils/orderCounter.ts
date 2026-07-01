import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

type StoreCounterConfig = { [key: string]: Json | undefined } & {
  order_counter_reset_at?: string | null;
};

const isPlainObject = (value: unknown): value is { [key: string]: Json | undefined } =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const getLocalDayStart = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

export const getOrderCounterResetAt = (config: unknown): string | null => {
  if (!isPlainObject(config)) return null;
  const value = (config as StoreCounterConfig).order_counter_reset_at;
  return typeof value === "string" && value.trim() ? value : null;
};

export const buildOrderCounterConfig = (config: unknown, resetAt: string): StoreCounterConfig => ({
  ...(isPlainObject(config) ? config : {}),
  order_counter_reset_at: resetAt,
});

export const getOrderCounterStartIso = (resetAt?: string | null) => {
  const todayStart = getLocalDayStart();
  const resetDate = resetAt ? new Date(resetAt) : null;
  if (resetDate && Number.isFinite(resetDate.getTime()) && resetDate > todayStart) {
    return resetDate.toISOString();
  }
  return todayStart.toISOString();
};

export const getNextStoreOrderNumber = async (storeId: string) => {
  const { data: storeData, error: storeError } = await supabase
    .from("stores")
    .select("fcm_config")
    .eq("id", storeId)
    .maybeSingle();

  if (storeError) {
    return { orderNumber: null, error: storeError.message };
  }

  const counterStartIso = getOrderCounterStartIso(getOrderCounterResetAt(storeData?.fcm_config));

  const { data, error } = await supabase
    .from("store_orders")
    .select("order_number")
    .eq("store_id", storeId)
    .gte("created_at", counterStartIso)
    .order("order_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return { orderNumber: null, error: error.message };
  }

  const lastNumber = Number(data?.order_number ?? 0);
  return { orderNumber: Number.isFinite(lastNumber) ? lastNumber + 1 : 1, error: null };
};