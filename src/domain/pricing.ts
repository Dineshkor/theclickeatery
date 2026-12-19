// Pricing rules: unit prices, rupee formatting and cart totals.
// Pure TypeScript: no React or DOM imports.

import type { CartLine, CartSummary, MenuItem, Selection, SummaryLine } from './types';

export type { CartSummary, SummaryLine };

/**
 * Unit price for an item with a selection (Req 4.6):
 * the selected variant's price when it has one, otherwise `basePrice` (0 if absent),
 * plus the prices of the selected add-ons. Unknown add-on ids are ignored.
 */
export function unitPrice(item: MenuItem, sel: Selection): number {
  const variant =
    sel.variantId === null ? undefined : item.variants?.find((v) => v.id === sel.variantId);
  const base = variant?.price ?? item.basePrice ?? 0;

  let addOnTotal = 0;
  for (const id of sel.addOnIds) {
    const addOn = item.addOns?.find((a) => a.id === id);
    if (addOn) addOnTotal += addOn.price;
  }
  return base + addOnTotal;
}

const inrNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** Formats whole rupees with en-IN grouping, e.g. 1250000 -> "₹12,50,000" (Req 3.2). */
export function formatINR(amount: number): string {
  return `₹${inrNumber.format(amount)}`;
}

/**
 * Resolves names from the menu index and computes line totals, item count and order total (Req 5.9).
 * Lines whose item is not in the index are skipped.
 */
export function summarizeCart(lines: CartLine[], index: Map<string, MenuItem>): CartSummary {
  const summaryLines: SummaryLine[] = [];
  let itemCount = 0;
  let orderTotal = 0;

  for (const line of lines) {
    const item = index.get(line.itemId);
    if (!item) continue;

    const selection: Selection = { variantId: line.variantId, addOnIds: line.addOnIds };
    const variant =
      line.variantId === null ? undefined : item.variants?.find((v) => v.id === line.variantId);
    const selected = new Set(line.addOnIds);
    const addOnNames = (item.addOns ?? []).filter((a) => selected.has(a.id)).map((a) => a.name);

    const price = unitPrice(item, selection);
    const lineTotal = price * line.quantity;

    summaryLines.push({
      key: line.key,
      itemName: item.name,
      variantName: variant?.name ?? null,
      addOnNames,
      quantity: line.quantity,
      unitPrice: price,
      lineTotal,
    });
    itemCount += line.quantity;
    orderTotal += lineTotal;
  }

  return { lines: summaryLines, itemCount, orderTotal };
}
