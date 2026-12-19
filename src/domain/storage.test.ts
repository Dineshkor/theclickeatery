import { describe, expect, it } from 'vitest';
import { cartReducer, lineKey } from './cart';
import { CART_STORAGE_KEY, CART_TTL_MS, restoreCart, serializeCart } from './storage';
import type { CartLine, MenuItem } from './types';

const tandoori: MenuItem = {
  id: 'tandoori-momo',
  name: 'Tandoori Momo',
  variants: [
    { id: 'veg', name: 'Veg', price: 130 },
    { id: 'chicken', name: 'Chicken', price: 170 },
  ],
  addOns: [{ id: 'jhol', name: 'Add Jhol', price: 40 }],
};
const hakka: MenuItem = {
  id: 'hakka-noodles',
  name: 'Hakka Noodles',
  basePrice: 100,
  addOns: [
    { id: 'egg', name: 'Egg', price: 20 },
    { id: 'chicken', name: 'Chicken', price: 40 },
  ],
};
const brownie: MenuItem = { id: 'chocolate-brownie', name: 'Chocolate Brownie', basePrice: 80 };

const index = new Map<string, MenuItem>([tandoori, hakka, brownie].map((i) => [i.id, i]));

function sampleCart(): CartLine[] {
  let state: CartLine[] = [];
  state = cartReducer(state, { type: 'add', itemId: 'tandoori-momo', selection: { variantId: 'chicken', addOnIds: ['jhol'] } });
  state = cartReducer(state, { type: 'add', itemId: 'tandoori-momo', selection: { variantId: 'chicken', addOnIds: ['jhol'] } });
  state = cartReducer(state, { type: 'add', itemId: 'hakka-noodles', selection: { variantId: null, addOnIds: ['egg', 'chicken'] } });
  state = cartReducer(state, { type: 'add', itemId: 'chocolate-brownie', selection: { variantId: null, addOnIds: [] } });
  return state;
}

const T0 = 1_700_000_000_000;
const EMPTY = { lines: [], table: null };

function stored(lines: unknown[], extra: Record<string, unknown> = {}): string {
  return JSON.stringify({ v: 1, savedAt: T0, table: '5', lines, ...extra });
}

describe('constants', () => {
  it('uses the documented key and a 3-hour TTL', () => {
    expect(CART_STORAGE_KEY).toBe('clickeatery.cart.v1');
    expect(CART_TTL_MS).toBe(3 * 60 * 60 * 1000);
  });
});

describe('serializeCart', () => {
  it('stores version, savedAt, table and lines without keys', () => {
    const parsed = JSON.parse(serializeCart(sampleCart(), '5', T0));
    expect(parsed.v).toBe(1);
    expect(parsed.savedAt).toBe(T0);
    expect(parsed.table).toBe('5');
    expect(parsed.lines).toHaveLength(3);
    for (const line of parsed.lines) {
      expect(Object.keys(line).sort()).toEqual(['addOnIds', 'itemId', 'quantity', 'variantId']);
    }
  });
});

describe('restoreCart', () => {
  it('round trips lines and table within the TTL', () => {
    const lines = sampleCart();
    const raw = serializeCart(lines, '5', T0);
    expect(restoreCart(raw, T0, index)).toEqual({ lines, table: '5' });
    expect(restoreCart(raw, T0 + CART_TTL_MS - 1, index)).toEqual({ lines, table: '5' });
  });

  it('round trips a null table', () => {
    const lines = sampleCart();
    expect(restoreCart(serializeCart(lines, null, T0), T0 + 1000, index)).toEqual({ lines, table: null });
  });

  it('discards a cart at exactly 3 hours and beyond', () => {
    const raw = serializeCart(sampleCart(), '5', T0);
    expect(restoreCart(raw, T0 + CART_TTL_MS, index)).toEqual(EMPTY);
    expect(restoreCart(raw, T0 + CART_TTL_MS * 10, index)).toEqual(EMPTY);
  });

  it('discards a cart saved in the future', () => {
    const raw = serializeCart(sampleCart(), '5', T0);
    expect(restoreCart(raw, T0 - 1, index)).toEqual(EMPTY);
  });

  it('returns empty for null and corrupt JSON without throwing', () => {
    expect(restoreCart(null, T0, index)).toEqual(EMPTY);
    expect(restoreCart('', T0, index)).toEqual(EMPTY);
    expect(restoreCart('{not json', T0, index)).toEqual(EMPTY);
    expect(restoreCart('null', T0, index)).toEqual(EMPTY);
    expect(restoreCart('[]', T0, index)).toEqual(EMPTY);
    expect(restoreCart('42', T0, index)).toEqual(EMPTY);
  });

  it('returns empty for a wrong version or shape', () => {
    expect(restoreCart(stored([], { v: 2 }), T0, index)).toEqual(EMPTY);
    expect(restoreCart(stored([], { v: '1' }), T0, index)).toEqual(EMPTY);
    expect(restoreCart(stored([], { savedAt: 'yesterday' }), T0, index)).toEqual(EMPTY);
    expect(restoreCart(JSON.stringify({ v: 1, savedAt: T0, table: '5', lines: 'x' }), T0, index)).toEqual(EMPTY);
  });

  it('drops lines with unknown items, variants or add-ons and keeps order', () => {
    const raw = stored([
      { itemId: 'chocolate-brownie', variantId: null, addOnIds: [], quantity: 2 },
      { itemId: 'removed-dish', variantId: null, addOnIds: [], quantity: 1 },
      { itemId: 'tandoori-momo', variantId: 'paneer', addOnIds: [], quantity: 1 },
      { itemId: 'tandoori-momo', variantId: null, addOnIds: [], quantity: 1 },
      { itemId: 'hakka-noodles', variantId: null, addOnIds: ['mushroom'], quantity: 1 },
      { itemId: 'hakka-noodles', variantId: null, addOnIds: ['egg', 'egg'], quantity: 1 },
      { itemId: 'tandoori-momo', variantId: 'veg', addOnIds: [], quantity: 3 },
    ]);
    const result = restoreCart(raw, T0, index);
    expect(result.table).toBe('5');
    expect(result.lines.map((l) => [l.itemId, l.variantId, l.quantity])).toEqual([
      ['chocolate-brownie', null, 2],
      ['tandoori-momo', 'veg', 3],
    ]);
  });

  it('drops malformed lines and out-of-range quantities', () => {
    const raw = stored([
      null,
      'brownie',
      { itemId: 'chocolate-brownie', variantId: null, addOnIds: [], quantity: 0 },
      { itemId: 'chocolate-brownie', variantId: null, addOnIds: [], quantity: 21 },
      { itemId: 'chocolate-brownie', variantId: null, addOnIds: [], quantity: 1.5 },
      { itemId: 'chocolate-brownie', variantId: null, addOnIds: 'none', quantity: 1 },
      { itemId: 'chocolate-brownie', variantId: 3, addOnIds: [], quantity: 1 },
      { itemId: 'chocolate-brownie', variantId: null, addOnIds: [], quantity: 20 },
    ]);
    expect(restoreCart(raw, T0, index).lines).toEqual([
      { key: lineKey('chocolate-brownie', { variantId: null, addOnIds: [] }), itemId: 'chocolate-brownie', variantId: null, addOnIds: [], quantity: 20 },
    ]);
  });

  it('rebuilds keys with sorted add-ons and merges duplicates up to the cap', () => {
    const raw = stored([
      { itemId: 'hakka-noodles', variantId: null, addOnIds: ['egg', 'chicken'], quantity: 15 },
      { itemId: 'hakka-noodles', variantId: null, addOnIds: ['chicken', 'egg'], quantity: 10 },
    ]);
    const { lines } = restoreCart(raw, T0, index);
    expect(lines).toHaveLength(1);
    expect(lines[0].key).toBe('hakka-noodles||chicken,egg');
    expect(lines[0].addOnIds).toEqual(['chicken', 'egg']);
    expect(lines[0].quantity).toBe(20);
  });

  it('nulls an invalid table but keeps the lines', () => {
    const line = { itemId: 'chocolate-brownie', variantId: null, addOnIds: [], quantity: 1 };
    for (const table of ['', 'way-too-long-id', '<b>5</b>', ' 5', 7, {}]) {
      const result = restoreCart(stored([line], { table }), T0, index);
      expect(result.table).toBeNull();
      expect(result.lines).toHaveLength(1);
    }
  });
});
