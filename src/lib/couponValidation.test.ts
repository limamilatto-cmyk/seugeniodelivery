import { describe, it, expect } from "vitest";
import { validateCoupon } from "./couponValidation";
import type { Coupon } from "@/types/delivery";

const base: Coupon = {
  id: "1",
  code: "DESC10",
  type: "percentual",
  value: 10,
  minOrder: 50,
  maxUses: 100,
  usedCount: 0,
  validFrom: new Date("2026-01-01"),
  validUntil: new Date("2099-01-01"),
  active: true,
};
const now = new Date("2026-06-26");

describe("validateCoupon", () => {
  it("aceita cupom válido", () => {
    const r = validateCoupon(base, 100, now);
    expect(r.valid).toBe(true);
  });

  it("rejeita cupom inexistente", () => {
    const r = validateCoupon(null, 100, now);
    expect(r).toEqual({ valid: false, error: "Cupom não encontrado" });
  });

  it("rejeita cupom inativo", () => {
    const r = validateCoupon({ ...base, active: false }, 100, now);
    expect(r).toMatchObject({ valid: false, error: "Este cupom está inativo" });
  });

  it("rejeita cupom expirado", () => {
    const r = validateCoupon({ ...base, validUntil: new Date("2026-01-02") }, 100, now);
    expect(r).toMatchObject({ valid: false, error: "Cupom expirado" });
  });

  it("rejeita cupom ainda não vigente", () => {
    const r = validateCoupon({ ...base, validFrom: new Date("2099-01-01") }, 100, now);
    expect(r).toMatchObject({ valid: false, error: "Cupom ainda não está válido" });
  });

  it("rejeita cupom esgotado", () => {
    const r = validateCoupon({ ...base, usedCount: 100 }, 100, now);
    expect(r).toMatchObject({ valid: false, error: "Cupom esgotado" });
  });

  it("rejeita pedido abaixo do mínimo", () => {
    const r = validateCoupon(base, 10, now);
    expect(r.valid).toBe(false);
    expect((r as { error: string }).error).toContain("Pedido mínimo");
  });
});
