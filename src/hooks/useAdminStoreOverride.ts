import { useState, useCallback } from "react";

const STORAGE_KEY = "admin_store_override";

function getStoredOverride(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function setStoredOverride(storeId: string | null) {
  try {
    if (storeId) {
      localStorage.setItem(STORAGE_KEY, storeId);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function useAdminStoreOverride() {
  const [overrideStoreId, setOverrideStoreId] = useState<string | null>(getStoredOverride);

  const setOverride = useCallback((storeId: string | null) => {
    setStoredOverride(storeId);
    setOverrideStoreId(storeId);
  }, []);

  const clearOverride = useCallback(() => {
    setStoredOverride(null);
    setOverrideStoreId(null);
  }, []);

  return { overrideStoreId, setOverride, clearOverride };
}
