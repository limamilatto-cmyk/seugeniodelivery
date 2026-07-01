// Encodes/decodes delivery + pickup times inside the single
// `stores.estimated_prep_time` text column using a "||" separator.
// Backward compatible: strings without "||" are treated as delivery-only.

export type PrepTimes = { delivery: string; pickup: string };

export function parsePrepTimes(raw: string | null | undefined): PrepTimes {
  if (!raw) return { delivery: "", pickup: "" };
  const [d = "", p = ""] = raw.split("||");
  return { delivery: d.trim(), pickup: p.trim() };
}

export function encodePrepTimes(delivery: string, pickup: string): string | null {
  const d = delivery.trim();
  const p = pickup.trim();
  if (!d && !p) return null;
  if (!p) return d;
  return `${d}||${p}`;
}