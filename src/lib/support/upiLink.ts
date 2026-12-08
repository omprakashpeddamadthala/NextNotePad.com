/**
 * Pure client-safe UPI deep link and Telegram URL helpers.
 */

export interface UpiPaymentParams {
  upiId: string;
  payeeName?: string | null;
  amount?: string | number | null;
  note?: string;
}

/**
 * Parses a user-entered rupee amount into a valid positive UPI amount string (max 2 decimals),
 * or returns `null` if blank or invalid.
 */
export function normalizeUpiAmount(raw: string | number | null | undefined): string | null {
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  if (!text) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const numeric = Number(text);
  if (!Number.isFinite(numeric) || numeric <= 0 || numeric > 100000) return null;
  return numeric % 1 === 0 ? String(numeric) : numeric.toFixed(2);
}

export function buildUpiPaymentUrl({
  upiId,
  payeeName,
  amount,
  note = "Support NextNotePad Developer",
}: UpiPaymentParams): string {
  const params = new URLSearchParams();
  params.set("pa", upiId.trim());
  params.set("pn", payeeName?.trim() || "NextNotePad Developer");
  const normalizedAmount = normalizeUpiAmount(amount);
  if (normalizedAmount) {
    params.set("am", normalizedAmount);
  }
  params.set("cu", "INR");
  if (note.trim()) {
    params.set("tn", note.trim());
  }
  return `upi://pay?${params.toString()}`;
}

export function buildTelegramUrl(handle: string): string {
  const clean = handle.trim().replace(/^@/, "");
  return `https://t.me/${encodeURIComponent(clean)}`;
}
