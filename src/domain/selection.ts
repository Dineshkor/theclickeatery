// Selection rules for menu items with variants and add-ons.
// Pure TypeScript: no React or DOM imports.

import type { MenuItem, Selection } from './types';

export type { Selection };

function hasVariants(item: MenuItem): boolean {
  return (item.variants?.length ?? 0) > 0;
}

function hasAddOns(item: MenuItem): boolean {
  return (item.addOns?.length ?? 0) > 0;
}

/** True when the item has at least one variant or add-on, so the options sheet must open (Req 4.1, 4.5). */
export function needsOptions(item: MenuItem): boolean {
  return hasVariants(item) || hasAddOns(item);
}

/**
 * A selection is valid when:
 * - the item has variants and `variantId` is one of them, or the item has none and `variantId` is null (Req 4.2);
 * - every add-on id belongs to the item, with no duplicates; zero add-ons is allowed (Req 4.3).
 */
export function isSelectionValid(item: MenuItem, sel: Selection): boolean {
  const variantOk = hasVariants(item)
    ? sel.variantId !== null && item.variants!.some((v) => v.id === sel.variantId)
    : sel.variantId === null;
  if (!variantOk) return false;

  const allowed = new Set((item.addOns ?? []).map((a) => a.id));
  const seen = new Set<string>();
  for (const id of sel.addOnIds) {
    if (!allowed.has(id) || seen.has(id)) return false;
    seen.add(id);
  }
  return true;
}
