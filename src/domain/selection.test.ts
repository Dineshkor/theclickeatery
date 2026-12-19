import { describe, expect, it } from 'vitest';
import type { MenuItem } from './types';
import { isSelectionValid, needsOptions } from './selection';

const creamyTomato: MenuItem = { id: 'creamy-tomato', name: 'Creamy Tomato', basePrice: 80 };

const tandooriMomo: MenuItem = {
  id: 'tandoori-momo',
  name: 'Tandoori Momo',
  variants: [
    { id: 'veg', name: 'Veg', price: 130 },
    { id: 'chicken', name: 'Chicken', price: 170 },
  ],
  addOns: [{ id: 'jhol', name: 'Add Jhol', price: 40 }],
};

const hakkaNoodles: MenuItem = {
  id: 'hakka-noodles',
  name: 'Hakka Noodles',
  basePrice: 100,
  addOns: [
    { id: 'egg', name: 'Egg', price: 20 },
    { id: 'paneer', name: 'Paneer', price: 30 },
    { id: 'chicken', name: 'Chicken', price: 40 },
  ],
};

describe('needsOptions', () => {
  it('is false for an item without variants or add-ons', () => {
    expect(needsOptions(creamyTomato)).toBe(false);
    expect(needsOptions({ ...creamyTomato, variants: [], addOns: [] })).toBe(false);
  });

  it('is true for an item with variants or add-ons', () => {
    expect(needsOptions(tandooriMomo)).toBe(true);
    expect(needsOptions(hakkaNoodles)).toBe(true);
  });
});

describe('isSelectionValid', () => {
  it('requires a variant when the item has variants', () => {
    expect(isSelectionValid(tandooriMomo, { variantId: null, addOnIds: [] })).toBe(false);
    expect(isSelectionValid(tandooriMomo, { variantId: 'veg', addOnIds: [] })).toBe(true);
    expect(isSelectionValid(tandooriMomo, { variantId: 'paneer', addOnIds: [] })).toBe(false);
  });

  it('requires a null variant when the item has no variants', () => {
    expect(isSelectionValid(creamyTomato, { variantId: null, addOnIds: [] })).toBe(true);
    expect(isSelectionValid(creamyTomato, { variantId: 'veg', addOnIds: [] })).toBe(false);
  });

  it('accepts any duplicate-free subset of the item add-ons', () => {
    expect(isSelectionValid(hakkaNoodles, { variantId: null, addOnIds: [] })).toBe(true);
    expect(isSelectionValid(hakkaNoodles, { variantId: null, addOnIds: ['chicken', 'egg'] })).toBe(true);
    expect(
      isSelectionValid(hakkaNoodles, { variantId: null, addOnIds: ['egg', 'paneer', 'chicken'] }),
    ).toBe(true);
  });

  it('rejects unknown or duplicate add-ons', () => {
    expect(isSelectionValid(hakkaNoodles, { variantId: null, addOnIds: ['jhol'] })).toBe(false);
    expect(isSelectionValid(hakkaNoodles, { variantId: null, addOnIds: ['egg', 'egg'] })).toBe(false);
    expect(isSelectionValid(creamyTomato, { variantId: null, addOnIds: ['egg'] })).toBe(false);
  });
});
