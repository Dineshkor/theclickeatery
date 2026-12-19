import { describe, expect, it } from 'vitest';
import type { CartLine, Selection } from './types';
import { MAX_QTY, cartReducer, lineKey } from './cart';

const plain: Selection = { variantId: null, addOnIds: [] };

function addMany(state: CartLine[], itemId: string, selection: Selection, times: number): CartLine[] {
  let s = state;
  for (let i = 0; i < times; i++) s = cartReducer(s, { type: 'add', itemId, selection });
  return s;
}

describe('lineKey', () => {
  it('ignores add-on order', () => {
    expect(lineKey('hakka-noodles', { variantId: null, addOnIds: ['egg', 'chicken'] })).toBe(
      lineKey('hakka-noodles', { variantId: null, addOnIds: ['chicken', 'egg'] }),
    );
  });

  it('differs by variant', () => {
    expect(lineKey('tandoori-momo', { variantId: 'veg', addOnIds: [] })).not.toBe(
      lineKey('tandoori-momo', { variantId: 'chicken', addOnIds: [] }),
    );
  });
});

describe('cartReducer', () => {
  it('adds a new line with quantity 1', () => {
    const s = cartReducer([], { type: 'add', itemId: 'creamy-tomato', selection: plain });
    expect(s).toEqual([
      { key: lineKey('creamy-tomato', plain), itemId: 'creamy-tomato', variantId: null, addOnIds: [], quantity: 1 },
    ]);
  });

  it('merges identical selections added twice', () => {
    const s = addMany([], 'creamy-tomato', plain, 2);
    expect(s).toHaveLength(1);
    expect(s[0].quantity).toBe(2);
  });

  it('merges selections that differ only in add-on order', () => {
    let s = cartReducer([], {
      type: 'add',
      itemId: 'hakka-noodles',
      selection: { variantId: null, addOnIds: ['egg', 'chicken'] },
    });
    s = cartReducer(s, {
      type: 'add',
      itemId: 'hakka-noodles',
      selection: { variantId: null, addOnIds: ['chicken', 'egg'] },
    });
    expect(s).toHaveLength(1);
    expect(s[0].quantity).toBe(2);
    expect(s[0].addOnIds).toEqual(['chicken', 'egg']);
  });

  it('creates a separate line for a different variant', () => {
    let s = cartReducer([], { type: 'add', itemId: 'tandoori-momo', selection: { variantId: 'veg', addOnIds: [] } });
    s = cartReducer(s, { type: 'add', itemId: 'tandoori-momo', selection: { variantId: 'chicken', addOnIds: [] } });
    expect(s).toHaveLength(2);
    expect(s.map((l) => l.variantId)).toEqual(['veg', 'chicken']);
  });

  it('caps quantity at 20 for add and increment', () => {
    const s = addMany([], 'creamy-tomato', plain, MAX_QTY + 5);
    expect(s[0].quantity).toBe(20);
    const after = cartReducer(s, { type: 'increment', key: s[0].key });
    expect(after[0].quantity).toBe(20);
    expect(after).toBe(s);
  });

  it('increments and decrements a line', () => {
    const s = addMany([], 'creamy-tomato', plain, 1);
    const key = s[0].key;
    const up = cartReducer(s, { type: 'increment', key });
    expect(up[0].quantity).toBe(2);
    const down = cartReducer(up, { type: 'decrement', key });
    expect(down[0].quantity).toBe(1);
  });

  it('removes the line when decremented at quantity 1', () => {
    const s = addMany([], 'creamy-tomato', plain, 1);
    expect(cartReducer(s, { type: 'decrement', key: s[0].key })).toEqual([]);
  });

  it('removes a line by key and keeps the others', () => {
    let s = addMany([], 'creamy-tomato', plain, 3);
    s = addMany(s, 'manchow', plain, 1);
    const after = cartReducer(s, { type: 'remove', key: s[0].key });
    expect(after.map((l) => l.itemId)).toEqual(['manchow']);
  });

  it('clears the cart', () => {
    const s = addMany([], 'creamy-tomato', plain, 2);
    expect(cartReducer(s, { type: 'clear' })).toEqual([]);
  });

  it('hydrates by replacing the state', () => {
    const lines: CartLine[] = [
      { key: lineKey('manchow', plain), itemId: 'manchow', variantId: null, addOnIds: [], quantity: 4 },
    ];
    const s = addMany([], 'creamy-tomato', plain, 1);
    expect(cartReducer(s, { type: 'hydrate', lines })).toBe(lines);
  });

  it('returns the same state for unknown keys and does not mutate input', () => {
    const s = addMany([], 'creamy-tomato', plain, 2);
    const snapshot = structuredClone(s);
    expect(cartReducer(s, { type: 'increment', key: 'nope' })).toBe(s);
    expect(cartReducer(s, { type: 'decrement', key: 'nope' })).toBe(s);
    expect(cartReducer(s, { type: 'remove', key: 'nope' })).toBe(s);
    cartReducer(s, { type: 'increment', key: s[0].key });
    cartReducer(s, { type: 'decrement', key: s[0].key });
    expect(s).toEqual(snapshot);
  });
});
