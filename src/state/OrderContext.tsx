// Order state for the customer flow: cart lines, table, customer form and last order.
// Business rules live in src/domain; this module wires them to React and browser storage.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import restaurant from '../config/restaurant';
import { withoutHidden } from '../domain/availability';
import { cartReducer } from '../domain/cart';
import { clampText, NAME_MAX, NOTES_MAX } from '../domain/customer';
import { mergeMenu } from '../domain/customMenu';
import { buildMenuIndex } from '../domain/menu';
import { summarizeCart } from '../domain/pricing';
import { CART_STORAGE_KEY, restoreCart, serializeCart } from '../domain/storage';
import { resolveTable } from '../domain/table';
import type { CartLine, CartSummary, Category, MenuItem, RestaurantConfig, Selection } from '../domain/types';
import { useLiveMenu } from './useLiveMenu';

export const LAST_ORDER_STORAGE_KEY = 'clickeatery.lastOrder.v1';
export const DISH_NOTES_STORAGE_KEY = 'clickeatery.dishNotes.v1';
export const DISH_NOTE_MAX = 100;

/** Raw phone input is kept as typed (validated at checkout), capped at this many characters. */
export const PHONE_INPUT_MAX = 20;

export interface CustomerForm {
  name: string;
  phone: string;
  notes: string;
}

export interface LastOrder {
  reference: string;
  whatsappUrl: string;
  /** The order as it was sent, so a later price change doesn't alter the confirmation screen. */
  summary?: CartSummary;
}

export interface OrderContextValue {
  config: RestaurantConfig;
  menuIndex: Map<string, MenuItem>;
  /** The menu customers can order from: config plus added dishes, without the hidden ones. */
  availableMenu: Category[];
  /** Names of hidden or deleted dishes removed from this cart, for the customer notice. */
  removedDishes: string[];
  removeUnavailable(): void;
  dismissRemovedDishes(): void;
  lines: CartLine[];
  table: string | null;
  summary: CartSummary;
  customer: CustomerForm;
  setCustomer(patch: Partial<CustomerForm>): void;
  /** Per-line kitchen notes keyed by CartLine.key; pruned automatically when a line is removed. */
  dishNotes: Record<string, string>;
  setDishNote(key: string, note: string): void;
  lastOrder: LastOrder | null;
  setLastOrder(order: LastOrder | null): void;
  addItem(itemId: string, selection: Selection): void;
  increment(key: string): void;
  decrement(key: string): void;
  removeLine(key: string): void;
  /** Total quantity of an item across all its cart lines. */
  quantityForItem(itemId: string): number;
  /** Clears the cart, the customer form and the last order (Req 7.6). */
  resetOrder(): void;
}

const OrderContext = createContext<OrderContextValue | null>(null);

const EMPTY_CUSTOMER: CustomerForm = { name: '', phone: '', notes: '' };

function readStorage(kind: 'localStorage' | 'sessionStorage', key: string): string | null {
  try {
    return window[kind].getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(kind: 'localStorage' | 'sessionStorage', key: string, value: string | null) {
  try {
    if (value === null) window[kind].removeItem(key);
    else window[kind].setItem(key, value);
  } catch {
    // Storage unavailable (private mode, quota). The app keeps working in memory.
  }
}

function readUrlTable(): string | null {
  try {
    return new URLSearchParams(window.location.search).get('table');
  } catch {
    return null;
  }
}

function parseDishNotes(raw: string | null): Record<string, string> {
  if (raw === null) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.trim() !== '') clean[k] = clampText(v.trim(), DISH_NOTE_MAX);
    }
    return clean;
  } catch {
    return {};
  }
}

function isSummary(value: unknown): value is CartSummary {
  if (typeof value !== 'object' || value === null) return false;
  const { lines, itemCount, orderTotal } = value as Record<string, unknown>;
  return (
    typeof itemCount === 'number' &&
    typeof orderTotal === 'number' &&
    Array.isArray(lines) &&
    lines.every(
      (line) =>
        typeof line?.key === 'string' &&
        typeof line.itemName === 'string' &&
        Array.isArray(line.addOnNames) &&
        typeof line.quantity === 'number' &&
        typeof line.unitPrice === 'number' &&
        typeof line.lineTotal === 'number',
    )
  );
}

function parseLastOrder(raw: string | null): LastOrder | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const { reference, whatsappUrl, summary } = value as Record<string, unknown>;
    if (typeof reference !== 'string' || typeof whatsappUrl !== 'string') return null;
    return isSummary(summary) ? { reference, whatsappUrl, summary } : { reference, whatsappUrl };
  } catch {
    return null;
  }
}

/** Removes the `table` query parameter from the address bar, keeping path, other params and hash. */
function removeTableFromUrl() {
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('table')) return;
    url.searchParams.delete('table');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // Ignore: leaving the parameter in place is harmless.
  }
}

export function OrderProvider({
  children,
  config = restaurant,
  now = Date.now,
}: {
  children: ReactNode;
  config?: RestaurantConfig;
  now?: () => number;
}) {
  const live = useLiveMenu();
  const menu = useMemo(() => mergeMenu(config.menu, live), [config.menu, live]);
  // Dishes seen during this visit stay in the index, so one the owner has just deleted still
  // has a name for the notice, and an order already sent keeps its lines.
  const seenDishes = useRef(new Map<string, MenuItem>());
  const menuIndex = useMemo(() => {
    for (const [id, item] of buildMenuIndex(menu)) seenDishes.current.set(id, item);
    return new Map(seenDishes.current);
  }, [menu]);

  // Computed once on first render (Req 1.2, 1.3, 5.11 to 5.14).
  const [initial] = useState(() => {
    const restored = restoreCart(readStorage('localStorage', CART_STORAGE_KEY), now(), menuIndex);
    return { lines: restored.lines, table: resolveTable(readUrlTable(), restored.table) };
  });

  const [lines, dispatch] = useReducer(cartReducer, initial.lines);
  const [table] = useState(initial.table);
  const [customer, setCustomerState] = useState<CustomerForm>(EMPTY_CUSTOMER);
  const [dishNotes, setDishNotesState] = useState<Record<string, string>>(() =>
    parseDishNotes(readStorage('sessionStorage', DISH_NOTES_STORAGE_KEY)),
  );
  const [lastOrder, setLastOrderState] = useState<LastOrder | null>(() =>
    parseLastOrder(readStorage('sessionStorage', LAST_ORDER_STORAGE_KEY)),
  );

  const availableMenu = useMemo(() => withoutHidden(menu, new Set(live.hidden)), [menu, live.hidden]);
  const [removedDishes, setRemovedDishes] = useState<string[]>([]);

  // Called by the screens where an order can still change, not by the order-sent screen,
  // so the summary of an order already sent stays as it was.
  const removeUnavailable = useCallback(() => {
    const available = buildMenuIndex(availableMenu);
    const gone = lines.filter((line) => !available.has(line.itemId));
    if (gone.length === 0) return;
    const names = gone.map((line) => menuIndex.get(line.itemId)?.name ?? line.itemId);
    setRemovedDishes((previous) => [...new Set([...previous, ...names])]);
    for (const line of gone) dispatch({ type: 'remove', key: line.key });
  }, [lines, availableMenu, menuIndex]);

  const dismissRemovedDishes = useCallback(() => setRemovedDishes([]), []);

  // Prune notes for any cart line that is no longer present.
  useEffect(() => {
    const activeKeys = new Set(lines.map((l) => l.key));
    setDishNotesState((prev) => {
      const keys = Object.keys(prev);
      if (keys.every((k) => activeKeys.has(k))) return prev;
      const next: Record<string, string> = {};
      for (const k of keys) {
        if (activeKeys.has(k)) next[k] = prev[k];
      }
      return next;
    });
  }, [lines]);

  useEffect(() => {
    const hasNotes = Object.keys(dishNotes).length > 0;
    writeStorage('sessionStorage', DISH_NOTES_STORAGE_KEY, hasNotes ? JSON.stringify(dishNotes) : null);
  }, [dishNotes]);

  useEffect(() => {
    removeTableFromUrl();
  }, []);

  // Persist cart and table on change (Req 5.10).
  useEffect(() => {
    writeStorage('localStorage', CART_STORAGE_KEY, serializeCart(lines, table, now()));
  }, [lines, table, now]);

  useEffect(() => {
    writeStorage(
      'sessionStorage',
      LAST_ORDER_STORAGE_KEY,
      lastOrder === null ? null : JSON.stringify(lastOrder),
    );
  }, [lastOrder]);

  const summary = useMemo(() => summarizeCart(lines, menuIndex), [lines, menuIndex]);

  const setCustomer = useCallback((patch: Partial<CustomerForm>) => {
    setCustomerState((prev) => ({
      name: patch.name !== undefined ? clampText(patch.name, NAME_MAX) : prev.name,
      phone: patch.phone !== undefined ? clampText(patch.phone, PHONE_INPUT_MAX) : prev.phone,
      notes: patch.notes !== undefined ? clampText(patch.notes, NOTES_MAX) : prev.notes,
    }));
  }, []);

  const setLastOrder = useCallback((order: LastOrder | null) => {
    setLastOrderState(order === null ? null : { ...order });
  }, []);

  const addItem = useCallback(
    (itemId: string, selection: Selection) => dispatch({ type: 'add', itemId, selection }),
    [],
  );
  const increment = useCallback((key: string) => dispatch({ type: 'increment', key }), []);
  const decrement = useCallback((key: string) => dispatch({ type: 'decrement', key }), []);
  const removeLine = useCallback((key: string) => dispatch({ type: 'remove', key }), []);

  const quantityForItem = useCallback(
    (itemId: string) =>
      lines.reduce((sum, line) => (line.itemId === itemId ? sum + line.quantity : sum), 0),
    [lines],
  );

  const setDishNote = useCallback((key: string, note: string) => {
    const trimmed = clampText(note.trim(), DISH_NOTE_MAX);
    setDishNotesState((prev) => {
      if (trimmed === '') {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      }
      if (prev[key] === trimmed) return prev;
      return { ...prev, [key]: trimmed };
    });
  }, []);

  const resetOrder = useCallback(() => {
    dispatch({ type: 'clear' });
    setCustomerState(EMPTY_CUSTOMER);
    setDishNotesState({});
    setLastOrderState(null);
  }, []);

  const value = useMemo<OrderContextValue>(
    () => ({
      config,
      menuIndex,
      availableMenu,
      removedDishes,
      removeUnavailable,
      dismissRemovedDishes,
      lines,
      table,
      summary,
      customer,
      setCustomer,
      dishNotes,
      setDishNote,
      lastOrder,
      setLastOrder,
      addItem,
      increment,
      decrement,
      removeLine,
      quantityForItem,
      resetOrder,
    }),
    [
      config,
      menuIndex,
      availableMenu,
      removedDishes,
      removeUnavailable,
      dismissRemovedDishes,
      lines,
      table,
      summary,
      customer,
      setCustomer,
      dishNotes,
      setDishNote,
      lastOrder,
      setLastOrder,
      addItem,
      increment,
      decrement,
      removeLine,
      quantityForItem,
      resetOrder,
    ],
  );

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}

export function useOrder(): OrderContextValue {
  const value = useContext(OrderContext);
  if (value === null) {
    throw new Error('useOrder must be used inside <OrderProvider>.');
  }
  return value;
}
