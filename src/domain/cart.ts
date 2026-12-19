// Cart line keys and the cart reducer.
// Pure TypeScript: no React or DOM imports.

import type { CartLine, Selection } from './types';

/** Maximum quantity for a single cart line. */
export const MAX_QTY = 20;

/**
 * Canonical key for an item plus selection. Add-on ids are sorted so that
 * selections differing only in add-on order produce the same key.
 */
export function lineKey(itemId: string, sel: Selection): string {
  const addOns = [...sel.addOnIds].sort().join(',');
  return `${itemId}|${sel.variantId ?? ''}|${addOns}`;
}

export type CartAction =
  | { type: 'add'; itemId: string; selection: Selection }
  | { type: 'increment'; key: string }
  | { type: 'decrement'; key: string }
  | { type: 'remove'; key: string }
  | { type: 'clear' }
  | { type: 'hydrate'; lines: CartLine[] };

function incrementAt(state: CartLine[], index: number): CartLine[] {
  const line = state[index];
  if (line.quantity >= MAX_QTY) return state;
  const next = state.slice();
  next[index] = { ...line, quantity: line.quantity + 1 };
  return next;
}

/**
 * Applies a cart action. Never mutates `state`; returns the same reference
 * when the action changes nothing.
 */
export function cartReducer(state: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case 'add': {
      const key = lineKey(action.itemId, action.selection);
      const index = state.findIndex((l) => l.key === key);
      if (index !== -1) return incrementAt(state, index);
      return [
        ...state,
        {
          key,
          itemId: action.itemId,
          variantId: action.selection.variantId,
          addOnIds: [...action.selection.addOnIds].sort(),
          quantity: 1,
        },
      ];
    }
    case 'increment': {
      const index = state.findIndex((l) => l.key === action.key);
      if (index === -1) return state;
      return incrementAt(state, index);
    }
    case 'decrement': {
      const index = state.findIndex((l) => l.key === action.key);
      if (index === -1) return state;
      const line = state[index];
      if (line.quantity <= 1) return state.filter((_, i) => i !== index);
      const next = state.slice();
      next[index] = { ...line, quantity: line.quantity - 1 };
      return next;
    }
    case 'remove': {
      if (!state.some((l) => l.key === action.key)) return state;
      return state.filter((l) => l.key !== action.key);
    }
    case 'clear':
      return state.length === 0 ? state : [];
    case 'hydrate':
      return action.lines;
    default:
      return state;
  }
}
