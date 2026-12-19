import { describe, expect, it } from 'vitest';
import { NAME_MAX, NOTES_MAX, PHONE_ERROR, clampText, validatePhone } from './customer';

describe('clampText', () => {
  it('returns the input unchanged when it fits', () => {
    expect(clampText('Rahul', NAME_MAX)).toBe('Rahul');
    expect(clampText('', NOTES_MAX)).toBe('');
  });

  it('cuts to the limit', () => {
    expect(clampText('a'.repeat(60), NAME_MAX)).toBe('a'.repeat(50));
    expect(clampText('b'.repeat(250), NOTES_MAX)).toHaveLength(200);
  });

  it('counts code points, so emoji are not split', () => {
    const s = '😀'.repeat(51);
    const out = clampText(s, NAME_MAX);
    expect(Array.from(out)).toHaveLength(50);
    expect(s.startsWith(out)).toBe(true);
  });
});

describe('validatePhone', () => {
  it('accepts empty input as no phone', () => {
    expect(validatePhone('')).toEqual({ ok: true, value: null });
    expect(validatePhone('   ')).toEqual({ ok: true, value: null });
  });

  it('accepts valid numbers and returns the bare 10 digits', () => {
    expect(validatePhone('9876543210')).toEqual({ ok: true, value: '9876543210' });
    expect(validatePhone('98765 43210')).toEqual({ ok: true, value: '9876543210' });
    expect(validatePhone('+91 98765-43210')).toEqual({ ok: true, value: '9876543210' });
    expect(validatePhone('09876543210')).toEqual({ ok: true, value: '9876543210' });
    expect(validatePhone(' 6000000000 ')).toEqual({ ok: true, value: '6000000000' });
  });

  it('rejects invalid numbers', () => {
    for (const bad of ['5876543210', '987654321', '98765432101', '98765abcde', '+44 9876543210', '919876543210']) {
      expect(validatePhone(bad)).toEqual({ ok: false, error: PHONE_ERROR });
    }
  });
});
