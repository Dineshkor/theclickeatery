// Cart persistence format: serialize to and restore from a JSON string.
// Pure TypeScript: no React or DOM imports. The caller reads and writes localStorage.

import { lineKey, MAX_QTY } from './cart';
import { isSelectionValid } from './selection';
import { parseTable } from './table';
import type { CartLine, MenuItem } from './types';

export const CART_STORAGE_KEY = 'clickeatery.cart.v1';

/** Stored carts older than this are discarded (Req 5.13). */
export const CART_TTL_MS = 3 * 60 * 60 * 1000;

interface StoredLine {
  itemId: string;
  variantId: string | null;
  addOnIds: string[];
  quantity: number;
}

interface StoredCart {
  v: 1;
  savedAt: number;
  table: string | null;
  lines: StoredLine[];
}

export interface RestoredCart {
  lines: CartLine[];
  table: string | null;
}

/** Serializes ids and quantities only. Names and prices are always read fresh from config. */
export function serializeCart(lines: CartLine[], table: string | null, savedAt: number): string {
  const stored: StoredCart = {
    v: 1,
    savedAt,
    table,
    lines: lines.map((l) => ({
      itemId: l.itemId,
      variantId: l.variantId,
      addOnIds: [...l.addOnIds],
      quantity: l.quantity,
    })),
  };
  return JSON.stringify(stored);
}

function empty(): RestoredCart {
  return { lines: [], table: null };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Returns a cart line for a stored line, or null when it is malformed or references missing ids (Req 5.12). */
function restoreLine(raw: unknown, index: Map<string, MenuItem>): CartLine | null {
  if (!isRecord(raw)) return null;
  const { itemId, variantId, addOnIds, quantity } = raw;

  if (typeof itemId !== 'string') return null;
  const item = index.get(itemId);
  if (!item) return null;

  if (variantId !== null && typeof variantId !== 'string') return null;
  if (!Array.isArray(addOnIds) || !addOnIds.every((id) => typeof id === 'string')) return null;
  if (typeof quantity !== 'number' || !Number.isInteger(quantity)) return null;
  if (quantity < 1 || quantity > MAX_QTY) return null;

  const selection = { variantId, addOnIds: addOnIds as string[] };
  if (!isSelectionValid(item, selection)) return null;

  return {
    key: lineKey(itemId, selection),
    itemId,
    variantId,
    addOnIds: [...selection.addOnIds].sort(),
    quantity,
  };
}

/**
 * Restores a cart saved by `serializeCart`. Never throws.
 * Returns an empty cart for null, corrupt JSON, a wrong shape or version,
 * or an age outside [0, CART_TTL_MS) (Req 5.13). Drops lines whose item,
 * variant or add-ons no longer exist (Req 5.12). Duplicate keys are merged,
 * capped at MAX_QTY, keeping the position of the first occurrence.
 */
export function restoreCart(
  raw: string | null,
  now: number,
  index: Map<string, MenuItem>,
): RestoredCart {
  if (raw === null) return empty();

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return empty();
  }

  if (!isRecord(parsed) || parsed.v !== 1) return empty();
  const { savedAt, table, lines } = parsed;

  if (typeof savedAt !== 'number' || !Number.isFinite(savedAt)) return empty();
  if (typeof now !== 'number' || !Number.isFinite(now)) return empty();
  const age = now - savedAt;
  if (age < 0 || age >= CART_TTL_MS) return empty();
  if (!Array.isArray(lines)) return empty();

  const restoredTable = typeof table === 'string' ? parseTable(table) : null;

  const result: CartLine[] = [];
  const positions = new Map<string, number>();
  for (const rawLine of lines) {
    const line = restoreLine(rawLine, index);
    if (!line) continue;
    const at = positions.get(line.key);
    if (at === undefined) {
      positions.set(line.key, result.length);
      result.push(line);
    } else {
      const existing = result[at];
      result[at] = { ...existing, quantity: Math.min(MAX_QTY, existing.quantity + line.quantity) };
    }
  }

  return { lines: result, table: restoredTable };
}
