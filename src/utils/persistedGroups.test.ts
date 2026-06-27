import { describe, it, expect, beforeEach } from "vitest";
import {
  createLoadedGuard,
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
});