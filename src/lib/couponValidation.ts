import type { Coupon } from "@/types/delivery";

export type CouponValidationResult =
  | { valid: true; coupon: Coupon }
  | { valid: false; error: string };

export function validateCoupon(
  coupon: Coupon | null | undefined,
  subtotal: number,
  now: Date = new Date(),
): CouponValidationResult {
  if (!coupon) return { valid: false, error: "Cupom não encontrado" };
  if (!coupon.active) return { valid: false, error: "Este cupom está inativo" };
  if (new Date(coupon.validUntil) < now) return { valid: false, error: "Cupom expirado" };
  if (new Date(coupon.validFrom) > now) return { valid: false, error: "Cupom ainda não está válido" };
  if (coupon.usedCount >= coupon.maxUses) return { valid: false, error: "Cupom esgotado" };
  if (coupon.minOrder && subtotal < coupon.minOrder) {
    return { valid: false, error: `Pedido mínimo de R$ ${coupon.minOrder.toFixed(2)}` };
  }
  return { valid: true, coupon };
}
