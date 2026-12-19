import { describe, expect, it } from 'vitest';
import { buildTableUrls, TABLE_COUNT_ERROR, validateTableCount } from './qr';
import { parseTable } from './table';

describe('validateTableCount', () => {
  it('accepts whole numbers from 1 to 100, trimmed', () => {
    expect(validateTableCount('1')).toEqual({ ok: true, count: 1 });
    expect(validateTableCount('100')).toEqual({ ok: true, count: 100 });
    expect(validateTableCount(' 12 ')).toEqual({ ok: true, count: 12 });
    expect(validateTableCount('05')).toEqual({ ok: true, count: 5 });
  });

  it('rejects out-of-range, decimals, signs, empty and non-numeric input', () => {
    for (const bad of ['0', '101', '-3', '+3', '2.5', '1e2', '', '   ', 'ten', '5a', '0x10']) {
      expect(validateTableCount(bad)).toEqual({ ok: false, error: TABLE_COUNT_ERROR });
    }
  });
});

describe('buildTableUrls', () => {
  it('builds tables 1..n in order with the site origin and path', () => {
    const urls = buildTableUrls('https://clickeatery.vercel.app', 3);
    expect(urls).toEqual([
      { table: '1', url: 'https://clickeatery.vercel.app/?table=1' },
      { table: '2', url: 'https://clickeatery.vercel.app/?table=2' },
      { table: '3', url: 'https://clickeatery.vercel.app/?table=3' },
    ]);
  });

  it('preserves a path with or without a trailing slash', () => {
    expect(buildTableUrls('https://example.com/menu', 1)[0].url).toBe('https://example.com/menu?table=1');
    expect(buildTableUrls('https://example.com/menu/', 1)[0].url).toBe('https://example.com/menu/?table=1');
    expect(buildTableUrls('https://example.com/', 1)[0].url).toBe('https://example.com/?table=1');
  });

  it('produces URLs whose table parameter parses back to the table number', () => {
    const siteUrl = 'https://clickeatery.vercel.app/';
    const site = new URL(siteUrl);
    const urls = buildTableUrls(siteUrl, 100);
    expect(urls).toHaveLength(100);
    urls.forEach((entry, i) => {
      const parsed = new URL(entry.url);
      expect(entry.table).toBe(String(i + 1));
      expect(parsed.origin).toBe(site.origin);
      expect(parsed.pathname).toBe(site.pathname);
      expect(parseTable(parsed.searchParams.get('table'))).toBe(entry.table);
    });
  });
});
