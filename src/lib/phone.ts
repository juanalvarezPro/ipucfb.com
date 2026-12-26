/** Celular colombiano (3xx…) → 57…; otro país se acepta con indicativo. */
export function normalizePhone(raw?: string | null): string | null {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (/^3\d{9}$/.test(digits)) return `57${digits}`;
  if (/^\d{11,15}$/.test(digits)) return digits;
  return null;
}
