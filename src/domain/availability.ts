// Removes dishes the staff have switched off.
// Pure TypeScript: no React or DOM imports.

import type { Category, MenuItem } from './types';

/**
 * The menu without the hidden dishes. Subcategories and categories left with no dishes
 * are dropped, including a new category that has none yet. The input is never mutated.
 */
export function withoutHidden(menu: Category[], hidden: ReadonlySet<string>): Category[] {
  const visible = (item: MenuItem) => !hidden.has(item.id);
  const result: Category[] = [];

  for (const category of menu) {
    const { items, subcategories, ...rest } = category;
    const keptItems = (items ?? []).filter(visible);
    const keptSubs = (subcategories ?? [])
      .map((sub) => ({ ...sub, items: sub.items.filter(visible) }))
      .filter((sub) => sub.items.length > 0);

    if (keptItems.length === 0 && keptSubs.length === 0) continue;

    const next: Category = { ...rest };
    if (keptItems.length > 0) next.items = keptItems;
    if (keptSubs.length > 0) next.subcategories = keptSubs;
    result.push(next);
  }

  return result;
}
