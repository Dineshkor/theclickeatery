import { describe, expect, it } from 'vitest';
import { buildWhatsAppUrl, isValidWhatsAppNumber } from './whatsapp';

describe('isValidWhatsAppNumber', () => {
  it('accepts 10 to 15 ASCII digits', () => {
    expect(isValidWhatsAppNumber('918800409053')).toBe(true);
    expect(isValidWhatsAppNumber('8800409053')).toBe(true);
    expect(isValidWhatsAppNumber('123456789012345')).toBe(true);
  });

  it('rejects letters, a plus sign, wrong lengths and non-ASCII digits', () => {
    expect(isValidWhatsAppNumber('8800409053a')).toBe(false);
    expect(isValidWhatsAppNumber('+918800409053')).toBe(false);
    expect(isValidWhatsAppNumber('123')).toBe(false);
    expect(isValidWhatsAppNumber('')).toBe(false);
    expect(isValidWhatsAppNumber('1234567890123456')).toBe(false);
    expect(isValidWhatsAppNumber('91 8800409053')).toBe(false);
    expect(isValidWhatsAppNumber('918800409053\n')).toBe(false);
    expect(isValidWhatsAppNumber('٩١٨٨٠٠٤٠٩٠٥٣')).toBe(false);
  });
});

describe('buildWhatsAppUrl', () => {
  it('builds a wa.me link with the message as the text parameter', () => {
    const message = '*New order*\nTotal: ₹660 & more #5? 2+2 🍜';
    const url = buildWhatsAppUrl('918800409053', message);
    const parsed = new URL(url);

    expect(url.startsWith('https://wa.me/918800409053?text=')).toBe(true);
    expect(parsed.host).toBe('wa.me');
    expect(parsed.pathname).toBe('/918800409053');
    expect(parsed.searchParams.get('text')).toBe(message);
  });
});
