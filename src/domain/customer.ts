// Customer detail helpers for the Checkout form. Pure module: no React or DOM imports.

export const NAME_MAX = 50;
export const NOTES_MAX = 200;

/** Returns the first `max` code points of `value` (the input itself when it already fits). */
export function clampText(value: string, max: number): string {
  const chars = Array.from(value);
  if (chars.length <= max) return value;
  return chars.slice(0, Math.max(0, max)).join('');
}

export type PhoneResult = { ok: true; value: string | null } | { ok: false; error: string };

export const PHONE_ERROR = 'Enter a 10-digit mobile number, e.g. 98765 43210';

const PHONE_PATTERN = /^(\+91|0)?[6-9]\d{9}$/;

/**
 * Validates an optional Indian mobile number.
 * Spaces and hyphens are removed first. Empty input is allowed (value null).
 * A valid number returns the bare 10 digits without the +91 or 0 prefix.
 */
export function validatePhone(raw: string): PhoneResult {
  const cleaned = raw.replace(/[\s-]/g, '');
  if (cleaned === '') return { ok: true, value: null };
  if (!PHONE_PATTERN.test(cleaned)) return { ok: false, error: PHONE_ERROR };
  return { ok: true, value: cleaned.slice(-10) };
}
