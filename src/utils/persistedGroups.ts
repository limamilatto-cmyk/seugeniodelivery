/**
 * Helpers for persisting addon-group state to localStorage without
 * the classic "initial empty state overwrites loaded data" race.
 *
 * Pattern:
 *   const guard = createLoadedGuard();
 *   const loaded = loadGroups(storage, key, fallback); // flips guard
 *   guard.markLoaded();
 *   safePersist(guard, storage, key, value); // no-op until markLoaded()
 */

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LoadedGuard {
  isLoaded(): boolean;
  markLoaded(): void;
}

export function createLoadedGuard(): LoadedGuard {
  let loaded = false;
  return {
    isLoaded: () => loaded,
    markLoaded: () => {
      loaded = true;
    },
  };
}

export function loadJSON<T>(storage: StorageLike, key: string, fallback: T): T {
  try {
    const raw = storage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Writes `value` as JSON to `storage[key]` only if the guard says the
 * initial load has completed. Returns true if it wrote, false if skipped.
 */
export function safePersist(
  guard: LoadedGuard,
  storage: StorageLike,
  key: string,
  value: unknown
): boolean {
  if (!guard.isLoaded()) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}