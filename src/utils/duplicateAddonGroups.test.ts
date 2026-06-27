import { describe, it, expect } from "vitest";
import { cloneAddonGroups } from "./duplicateAddonGroups";

describe("cloneAddonGroups", () => {
  it("remaps addon IDs to the new product IDs", () => {
    const oldGroups = { a1: "Calda", a2: "Calda", a3: "Frutas" };
    const idMap = { a1: "n1", a2: "n2", a3: "n3" };
    const { newGroups } = cloneAddonGroups(oldGroups, ["Complementos", "Calda", "Frutas"], idMap);
    expect(newGroups).toEqual({ n1: "Calda", n2: "Calda", n3: "Frutas" });
  });

  it("preserves the persisted group order", () => {
    const { finalOrder } = cloneAddonGroups({}, ["Complementos", "Calda", "Frutas"], {});
    expect(finalOrder).toEqual(["Complementos", "Calda", "Frutas"]);
  });

  it("includes empty groups (no items) from the persisted order", () => {
    const { newGroups, finalOrder } = cloneAddonGroups({}, ["Complementos", "Promoções"], {});
    expect(newGroups).toEqual({});
    expect(finalOrder).toContain("Promoções");
    expect(finalOrder).toContain("Complementos");
  });

  it("falls back to default 'Complementos' when order is empty", () => {
    const { finalOrder } = cloneAddonGroups({}, [], {});
    expect(finalOrder).toEqual(["Complementos"]);
  });

  it("adds groups referenced by addons but missing from the order", () => {
    const oldGroups = { a1: "Extras" };
    const { finalOrder } = cloneAddonGroups(oldGroups, ["Complementos"], { a1: "n1" });
    expect(finalOrder).toEqual(["Complementos", "Extras"]);
  });

  it("skips addons whose new ID is not in the idMap", () => {
    const oldGroups = { a1: "Calda", a2: "Calda" };
    const { newGroups } = cloneAddonGroups(oldGroups, ["Calda"], { a1: "n1" });
    expect(newGroups).toEqual({ n1: "Calda" });
  });

  it("does not duplicate groups already present in the order", () => {
    const oldGroups = { a1: "Calda" };
    const { finalOrder } = cloneAddonGroups(oldGroups, ["Complementos", "Calda"], { a1: "n1" });
    expect(finalOrder.filter((g) => g === "Calda").length).toBe(1);
  });
});