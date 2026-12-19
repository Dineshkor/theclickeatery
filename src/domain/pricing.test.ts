import { describe, expect, it } from 'vitest';
import { formatINR, summarizeCart, unitPrice } from './pricing';
import type { CartLine, MenuItem } from './types';

const momoAddOns = [{ id: 'add-jhol', name: 'Add Jhol', price: 40 }];
const noodleAddOns = [
  { id: 'egg', name: 'Egg', price: 20 },
  { id: 'paneer', name: 'Paneer', price: 30 },
  { id: 'chicken', name: 'Chicken', price: 40 },
];

const tandooriMomo: MenuItem = {
  id: 'tandoori-momo',
  name: 'Tandoori Momo',
  variants: [
    { id: 'veg', name: 'Veg', price: 130 },
    { id: 'chicken', name: 'Chicken', price: 170 },
  ],
  addOns: momoAddOns,
};

const hakkaNoodles: MenuItem = {
  id: 'hakka-noodles',
  name: 'Hakka Noodles',
  basePrice: 100,
  addOns: noodleAddOns,
};

const chickenMomo: MenuItem = {
  id: 'chicken-momo',
  name: 'Chicken Momo',
  basePrice: 150,
  variants: [
    { id: 'steam', name: 'Steam' },
    { id: 'potsticker', name: 'Potsticker' },
  ],
  addOns: momoAddOns,
};

const brownie: MenuItem = { id: 'chocolate-brownie', name: 'Chocolate Brownie', basePrice: 80 };

const index = new Map<string, MenuItem>(
  [tandooriMomo, hakkaNoodles, chickenMomo, brownie].map((i) => [i.id, i]),
);

describe('unitPrice', () => {
  it('uses the priced variant plus add-ons', () => {
    expect(unitPrice(tandooriMomo, { variantId: 'chicken', addOnIds: ['add-jhol'] })).toBe(210);
  });

  it('uses basePrice plus several add-ons', () => {
    expect(unitPrice(hakkaNoodles, { variantId: null, addOnIds: ['egg', 'chicken'] })).toBe(160);
  });

  it('falls back to basePrice for an unpriced variant', () => {
    expect(unitPrice(chickenMomo, { variantId: 'steam', addOnIds: [] })).toBe(150);
  });

  it('does not depend on add-on order', () => {
    const a = unitPrice(hakkaNoodles, { variantId: null, addOnIds: ['chicken', 'egg', 'paneer'] });
    const b = unitPrice(hakkaNoodles, { variantId: null, addOnIds: ['paneer', 'egg', 'chicken'] });
    expect(a).toBe(190);
    expect(b).toBe(a);
  });

  it('ignores unknown add-on ids', () => {
    expect(unitPrice(brownie, { variantId: null, addOnIds: ['nope'] })).toBe(80);
  });
});

describe('formatINR', () => {
  it('formats with the rupee symbol and en-IN grouping', () => {
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(80)).toBe('₹80');
    expect(formatINR(1250)).toBe('₹1,250');
    expect(formatINR(1250000)).toBe('₹12,50,000');
  });
});

describe('summarizeCart', () => {
  it('resolves names and computes totals', () => {
    const lines: CartLine[] = [
      { key: 'k1', itemId: 'tandoori-momo', variantId: 'chicken', addOnIds: ['add-jhol'], quantity: 2 },
      { key: 'k2', itemId: 'hakka-noodles', variantId: null, addOnIds: ['chicken', 'egg'], quantity: 1 },
      { key: 'k3', itemId: 'chocolate-brownie', variantId: null, addOnIds: [], quantity: 1 },
    ];
    const summary = summarizeCart(lines, index);

    expect(summary.lines).toEqual([
      {
        key: 'k1',
        itemName: 'Tandoori Momo',
        variantName: 'Chicken',
        addOnNames: ['Add Jhol'],
        quantity: 2,
        unitPrice: 210,
        lineTotal: 420,
      },
      {
        key: 'k2',
        itemName: 'Hakka Noodles',
        variantName: null,
        addOnNames: ['Egg', 'Chicken'],
        quantity: 1,
        unitPrice: 160,
        lineTotal: 160,
      },
      {
        key: 'k3',
        itemName: 'Chocolate Brownie',
        variantName: null,
        addOnNames: [],
        quantity: 1,
        unitPrice: 80,
        lineTotal: 80,
      },
    ]);
    expect(summary.itemCount).toBe(4);
    expect(summary.orderTotal).toBe(660);
  });

  it('skips lines whose item is not in the index', () => {
    const lines: CartLine[] = [
      { key: 'gone', itemId: 'removed-dish', variantId: null, addOnIds: [], quantity: 3 },
      { key: 'k1', itemId: 'chicken-momo', variantId: 'steam', addOnIds: [], quantity: 1 },
    ];
    const summary = summarizeCart(lines, index);
    expect(summary.lines.map((l) => l.key)).toEqual(['k1']);
    expect(summary.lines[0].variantName).toBe('Steam');
    expect(summary.itemCount).toBe(1);
    expect(summary.orderTotal).toBe(150);
  });

  it('returns an empty summary for an empty cart', () => {
    expect(summarizeCart([], index)).toEqual({ lines: [], itemCount: 0, orderTotal: 0 });
  });
});
