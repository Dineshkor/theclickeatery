import { describe, expect, it } from 'vitest';
import { parseTable, resolveTable, TABLE_PATTERN } from './table';

describe('parseTable', () => {
  it('accepts valid table identifiers', () => {
    expect(parseTable('5')).toBe('5');
    expect(parseTable('A-12')).toBe('A-12');
    expect(parseTable('abcdefghij')).toBe('abcdefghij');
  });

  it('rejects null, empty, too long, untrimmed and invalid characters', () => {
    expect(parseTable(null)).toBeNull();
    expect(parseTable('')).toBeNull();
    expect(parseTable('abcdefghijk')).toBeNull();
    expect(parseTable(' 5')).toBeNull();
    expect(parseTable('5 ')).toBeNull();
    expect(parseTable('5\n')).toBeNull();
    expect(parseTable('<script>')).toBeNull();
    expect(parseTable('t_1')).toBeNull();
  });

  it('exports the table pattern', () => {
    expect(TABLE_PATTERN.test('12')).toBe(true);
  });
});

describe('resolveTable', () => {
  it('prefers a valid URL value over the restored value', () => {
    expect(resolveTable('7', '3')).toBe('7');
  });

  it('falls back to the restored value when the URL value is missing or invalid', () => {
    expect(resolveTable(null, '3')).toBe('3');
    expect(resolveTable('bad value!', '3')).toBe('3');
  });

  it('returns null when neither value is valid', () => {
    expect(resolveTable(null, null)).toBeNull();
    expect(resolveTable('', null)).toBeNull();
    expect(resolveTable('bad!', 'also bad!')).toBeNull();
  });
});
