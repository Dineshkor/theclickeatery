export const MIN_TABLES = 1;
export const MAX_TABLES = 100;
export const TABLE_COUNT_ERROR = 'Enter a whole number from 1 to 100';

export type CountResult = { ok: true; count: number } | { ok: false; error: string };

/**
 * Accepts a whole number from 1 to 100 written with ASCII digits only, after trimming.
 * Leading zeros are allowed ("05" is 5). Decimals, signs, exponents and text are rejected (Req 2.5).
 */
export function validateTableCount(input: string): CountResult {
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed)) return { ok: false, error: TABLE_COUNT_ERROR };
  const count = Number(trimmed);
  if (count < MIN_TABLES || count > MAX_TABLES) return { ok: false, error: TABLE_COUNT_ERROR };
  return { ok: true, count };
}

/**
 * Builds one URL per table, "1" to "count" in order (Req 2.1, 2.2).
 * Each URL keeps the site URL's origin and path and sets the `table` search parameter.
 */
export function buildTableUrls(siteUrl: string, count: number): { table: string; url: string }[] {
  const result: { table: string; url: string }[] = [];
  for (let i = 1; i <= count; i++) {
    const url = new URL(siteUrl);
    const table = String(i);
    url.searchParams.set('table', table);
    result.push({ table, url: url.toString() });
  }
  return result;
}
