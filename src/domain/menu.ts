// Menu helpers: config validation and item lookup.
// Pure TypeScript: no React or DOM imports.

import type { Category, MenuItem } from './types';

/** Every item in config order: category items first, then each subcategory's items. */
function allItems(menu: Category[]): MenuItem[] {
  const items: MenuItem[] = [];
  for (const category of menu) {
    if (category.items) items.push(...category.items);
    for (const sub of category.subcategories ?? []) items.push(...sub.items);
  }
  return items;
}

function isValidPrice(price: number): boolean {
  return Number.isInteger(price) && price >= 0;
}

function findDuplicates(ids: string[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) dupes.add(id);
    else seen.add(id);
  }
  return [...dupes];
}

function validateItem(item: MenuItem): string[] {
  const errors: string[] = [];
  const variants = item.variants ?? [];
  const addOns = item.addOns ?? [];

  const pricedCount = variants.filter((v) => v.price !== undefined).length;
  const allVariantsPriced = variants.length > 0 && pricedCount === variants.length;

  if (pricedCount > 0 && pricedCount < variants.length) {
    errors.push(`Item "${item.id}" mixes priced and unpriced variants`);
  }
  if (item.basePrice === undefined && !allVariantsPriced) {
    errors.push(`Item "${item.id}" has no price: set basePrice or give every variant a price`);
  }

  if (item.basePrice !== undefined && !isValidPrice(item.basePrice)) {
    errors.push(
      `Item "${item.id}" has invalid basePrice ${item.basePrice}: must be a whole number of rupees, 0 or more`,
    );
  }
  for (const v of variants) {
    if (v.price !== undefined && !isValidPrice(v.price)) {
      errors.push(
        `Item "${item.id}" variant "${v.id}" has invalid price ${v.price}: must be a whole number of rupees, 0 or more`,
      );
    }
  }
  for (const a of addOns) {
    if (!isValidPrice(a.price)) {
      errors.push(
        `Item "${item.id}" add-on "${a.id}" has invalid price ${a.price}: must be a whole number of rupees, 0 or more`,
      );
    }
  }

  for (const id of findDuplicates(variants.map((v) => v.id))) {
    errors.push(`Item "${item.id}" has duplicate variant id "${id}"`);
  }
  for (const id of findDuplicates(addOns.map((a) => a.id))) {
    errors.push(`Item "${item.id}" has duplicate add-on id "${id}"`);
  }

  return errors;
}

/** Returns every problem found in the menu config. An empty array means the menu is valid. */
export function validateMenu(menu: Category[]): string[] {
  const items = allItems(menu);
  const errors: string[] = [];
  for (const id of findDuplicates(items.map((i) => i.id))) {
    errors.push(`Duplicate item id "${id}": item ids must be unique across the whole menu`);
  }
  for (const item of items) errors.push(...validateItem(item));
  return errors;
}

/** Maps each item id to its item. */
export function buildMenuIndex(menu: Category[]): Map<string, MenuItem> {
  const index = new Map<string, MenuItem>();
  for (const item of allItems(menu)) index.set(item.id, item);
  return index;
}

/**
 * Keeps only items whose name contains the trimmed query, ignoring case.
 * Config order is preserved, and subcategories or categories left with no items are dropped.
 * An empty or whitespace-only query returns the menu unchanged (the same array).
 * The input is never mutated.
 */
export function filterMenu(menu: Category[], query: string): Category[] {
  const needle = query.trim().toLowerCase();
  if (needle === '') return menu;

  const matches = (item: MenuItem) => item.name.toLowerCase().includes(needle);
  const result: Category[] = [];

  for (const category of menu) {
    const { items, subcategories, ...rest } = category;
    const keptItems = (items ?? []).filter(matches);
    const keptSubs = (subcategories ?? [])
      .map((sub) => ({ ...sub, items: sub.items.filter(matches) }))
      .filter((sub) => sub.items.length > 0);

    if (keptItems.length === 0 && keptSubs.length === 0) continue;

    const filtered: Category = { ...rest };
    if (keptItems.length > 0) filtered.items = keptItems;
    if (keptSubs.length > 0) filtered.subcategories = keptSubs;
    result.push(filtered);
  }

  return result;
}
