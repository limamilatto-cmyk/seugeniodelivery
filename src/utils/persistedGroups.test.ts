import { describe, it, expect, beforeEach } from "vitest";
import {
  DEFAULT_ADDON_GROUP_ORDER,
  createAlwaysLoadedGuard,
  createLoadedGuard,
  getAddonGroupStorageKeys,
  loadPersistedAddonGroups,
  loadJSON,
  safePersist,
  type StorageLike,
} from "./persistedGroups";

function memStorage(initial: Record<string, string> = {}): StorageLike & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

describe("createLoadedGuard", () => {
  it("starts not loaded and flips on markLoaded", () => {
    const g = createLoadedGuard();
    expect(g.isLoaded()).toBe(false);
    g.markLoaded();
    expect(g.isLoaded()).toBe(true);
  });
});

describe("createAlwaysLoadedGuard", () => {
  it("allows persistence immediately when state is synchronously hydrated", () => {
    const guard = createAlwaysLoadedGuard();
    expect(guard.isLoaded()).toBe(true);
  });
});

describe("addon group storage helpers", () => {
  it("builds stable localStorage keys for a product", () => {
    expect(getAddonGroupStorageKeys("prod-1")).toEqual({
      groupsKey: "addon_groups_prod-1",
      orderKey: "addon_group_order_prod-1",
    });
  });

  it("hydrates group map and order synchronously before any persist effect can run", () => {
    const storage = memStorage({
      "addon_groups_prod-1": JSON.stringify({ addon1: "Bebidas", addon2: "Sobremesas" }),
      "addon_group_order_prod-1": JSON.stringify(["Complementos", "Bebidas", "Sobremesas", "Sem itens"]),
    });

    const hydrated = loadPersistedAddonGroups(storage, "prod-1");

    expect(hydrated.groupMap).toEqual({ addon1: "Bebidas", addon2: "Sobremesas" });
    expect(hydrated.groupOrder).toEqual(["Complementos", "Bebidas", "Sobremesas", "Sem itens"]);
  });

  it("uses a fresh default order when nothing is saved", () => {
    const storage = memStorage();
    const first = loadPersistedAddonGroups(storage, "prod-1");
    const second = loadPersistedAddonGroups(storage, "prod-1");

    expect(first.groupOrder).toEqual(DEFAULT_ADDON_GROUP_ORDER);
    expect(second.groupOrder).toEqual(DEFAULT_ADDON_GROUP_ORDER);
    expect(first.groupOrder).not.toBe(second.groupOrder);
  });
});

describe("loadJSON", () => {
  it("returns fallback when key missing", () => {
    const s = memStorage();
    expect(loadJSON(s, "x", { a: 1 })).toEqual({ a: 1 });
  });
  it("parses stored JSON", () => {
    const s = memStorage({ x: '{"a":2}' });
    expect(loadJSON(s, "x", { a: 1 })).toEqual({ a: 2 });
  });
  it("returns fallback on parse error", () => {
    const s = memStorage({ x: "not-json" });
    expect(loadJSON(s, "x", ["Complementos"])).toEqual(["Complementos"]);
  });
});

describe("safePersist", () => {
  let storage: ReturnType<typeof memStorage>;
  beforeEach(() => {
    storage = memStorage({ groups: '{"id1":"Bebidas","id2":"Sobremesas"}' });
  });

  it("does NOT overwrite when guard not loaded (the race we are fixing)", () => {
    const guard = createLoadedGuard();
    const wrote = safePersist(guard, storage, "groups", {}); // initial empty state
    expect(wrote).toBe(false);
    expect(storage.data.groups).toBe('{"id1":"Bebidas","id2":"Sobremesas"}');
  });

  it("writes once guard is marked loaded", () => {
    const guard = createLoadedGuard();
    guard.markLoaded();
    const wrote = safePersist(guard, storage, "groups", { id1: "Bebidas" });
    expect(wrote).toBe(true);
    expect(JSON.parse(storage.data.groups)).toEqual({ id1: "Bebidas" });
  });

  it("full flow: load → mark → persist preserves duplicated groups", () => {
    // Simulate a freshly duplicated product: localStorage already populated
    // by the duplicate routine with 2 groups.
    const guard = createLoadedGuard();

    // 1) Initial mount: write effect would fire with empty state.
    expect(safePersist(guard, storage, "groups", {})).toBe(false);
    expect(safePersist(guard, storage, "order", [])).toBe(false);

    // 2) Load effect reads localStorage and flips the guard.
    const groups = loadJSON<Record<string, string>>(storage, "groups", {});
    const order = loadJSON<string[]>(storage, "order", ["Complementos"]);
    guard.markLoaded();

    expect(groups).toEqual({ id1: "Bebidas", id2: "Sobremesas" });
    expect(order).toEqual(["Complementos"]);

    // 3) Subsequent writes (with loaded state) succeed.
    expect(safePersist(guard, storage, "groups", groups)).toBe(true);
    expect(JSON.parse(storage.data.groups)).toEqual(groups);
  });

  it("synchronous hydration + immediate persist keeps all duplicated categories", () => {
    const productId = "duplicated-product";
    const { groupsKey, orderKey } = getAddonGroupStorageKeys(productId);
    const storage = memStorage({
      [groupsKey]: JSON.stringify({ new1: "Bebidas", new2: "Sobremesas" }),
      [orderKey]: JSON.stringify(["Complementos", "Bebidas", "Sobremesas", "Grupo vazio"]),
    });

    const hydrated = loadPersistedAddonGroups(storage, productId);
    const guard = createAlwaysLoadedGuard();

    expect(safePersist(guard, storage, groupsKey, hydrated.groupMap)).toBe(true);
    expect(safePersist(guard, storage, orderKey, hydrated.groupOrder)).toBe(true);

    expect(JSON.parse(storage.data[groupsKey])).toEqual({ new1: "Bebidas", new2: "Sobremesas" });
    expect(JSON.parse(storage.data[orderKey])).toEqual(["Complementos", "Bebidas", "Sobremesas", "Grupo vazio"]);
  });
});