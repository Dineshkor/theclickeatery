/** A valid table identifier: 1 to 10 ASCII letters, digits or hyphens. */
export const TABLE_PATTERN = /^[A-Za-z0-9-]{1,10}$/;

/** Returns the raw value when it is a valid table identifier, otherwise null. No trimming. */
export function parseTable(raw: string | null): string | null {
  if (raw === null) return null;
  return TABLE_PATTERN.test(raw) ? raw : null;
}

/**
 * A valid URL value wins (Req 5.14). Otherwise a valid restored value is used.
 * Otherwise there is no table (Req 1.3).
 */
export function resolveTable(urlRaw: string | null, restored: string | null): string | null {
  return parseTable(urlRaw) ?? parseTable(restored);
}
