import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { restaurant } from '../config/restaurant';
import { lineKey } from '../domain/cart';
import { CART_STORAGE_KEY, CART_TTL_MS, serializeCart } from '../domain/storage';
import type { CartLine } from '../domain/types';
import { LAST_ORDER_STORAGE_KEY, OrderProvider, useOrder } from './OrderContext';

const NOW = 1_800_000_000_000;

function setup(nowValue = NOW) {
  const now = () => nowValue;
  const wrapper = ({ children }: { children: ReactNode }) => (
    <OrderProvider now={now}>{children}</OrderProvider>
  );
  return renderHook(() => useOrder(), { wrapper });
}

function storedLine(itemId: string, variantId: string | null, addOnIds: string[], quantity: number): CartLine {
  return { key: lineKey(itemId, { variantId, addOnIds }), itemId, variantId, addOnIds, quantity };
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.pushState(null, '', '/');
});

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('OrderProvider', () => {
  it('throws a clear error outside the provider', () => {
    expect(() => renderHook(() => useOrder())).toThrow(/OrderProvider/);
  });

  it('restores a stored cart and table within the TTL (Req 5.11)', () => {
    const lines = [
      storedLine('tandoori-momo', 'chicken', ['add-jhol'], 2),
      storedLine('creamy-tomato', null, [], 1),
    ];
    localStorage.setItem(CART_STORAGE_KEY, serializeCart(lines, '7', NOW - CART_TTL_MS + 1000));

    const { result } = setup();

    expect(result.current.lines).toEqual(lines);
    expect(result.current.table).toBe('7');
    expect(result.current.summary.itemCount).toBe(3);
    expect(result.current.summary.orderTotal).toBe(2 * (170 + 40) + 80);
    expect(result.current.quantityForItem('tandoori-momo')).toBe(2);
  });

  it('discards an expired stored cart (Req 5.13)', () => {
    const lines = [storedLine('creamy-tomato', null, [], 1)];
    localStorage.setItem(CART_STORAGE_KEY, serializeCart(lines, '7', NOW - CART_TTL_MS));

    const { result } = setup();

    expect(result.current.lines).toEqual([]);
    expect(result.current.table).toBeNull();
  });

  it('prefers a valid URL table over the restored one and removes it from the URL (Req 5.14)', () => {
    localStorage.setItem(CART_STORAGE_KEY, serializeCart([], '7', NOW - 1000));
    window.history.pushState(null, '', '/?foo=1&table=5#top');

    const { result } = setup();

    expect(result.current.table).toBe('5');
    expect(window.location.pathname).toBe('/');
    expect(window.location.search).toBe('?foo=1');
    expect(window.location.hash).toBe('#top');
  });

  it('ignores an invalid URL table and keeps the restored one (Req 1.3)', () => {
    localStorage.setItem(CART_STORAGE_KEY, serializeCart([], '7', NOW - 1000));
    window.history.pushState(null, '', '/?table=not%20valid!');

    const { result } = setup();

    expect(result.current.table).toBe('7');
    expect(window.location.search).toBe('');
  });

  it('persists the cart and table to localStorage after adding an item (Req 5.10)', () => {
    window.history.pushState(null, '', '/?table=3');
    const { result } = setup();

    act(() => result.current.addItem('creamy-tomato', { variantId: null, addOnIds: [] }));
    act(() => result.current.addItem('creamy-tomato', { variantId: null, addOnIds: [] }));

    const stored = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? 'null');
    expect(stored).toEqual({
      v: 1,
      savedAt: NOW,
      table: '3',
      lines: [{ itemId: 'creamy-tomato', variantId: null, addOnIds: [], quantity: 2 }],
    });
  });

  it('updates lines with increment, decrement and removeLine', () => {
    const { result } = setup();
    act(() => result.current.addItem('hakka-noodles', { variantId: null, addOnIds: ['egg'] }));
    const key = result.current.lines[0].key;

    act(() => result.current.increment(key));
    expect(result.current.quantityForItem('hakka-noodles')).toBe(2);
    act(() => result.current.decrement(key));
    expect(result.current.quantityForItem('hakka-noodles')).toBe(1);
    act(() => result.current.removeLine(key));
    expect(result.current.lines).toEqual([]);
  });

  it('clamps customer form values and keeps unpatched fields', () => {
    const { result } = setup();

    act(() => result.current.setCustomer({ name: 'a'.repeat(80), notes: 'n'.repeat(300) }));
    act(() => result.current.setCustomer({ phone: '9'.repeat(30) }));

    expect(result.current.customer).toEqual({
      name: 'a'.repeat(50),
      phone: '9'.repeat(20),
      notes: 'n'.repeat(200),
    });
  });

  it('mirrors lastOrder to sessionStorage and restores it on remount', () => {
    const order = { reference: 'CE-1842-K7Q', whatsappUrl: 'https://wa.me/918800409053?text=hi' };
    const first = setup();

    act(() => first.result.current.setLastOrder(order));
    expect(JSON.parse(sessionStorage.getItem(LAST_ORDER_STORAGE_KEY) ?? 'null')).toEqual(order);
    first.unmount();

    const second = setup();
    expect(second.result.current.lastOrder).toEqual(order);

    act(() => second.result.current.setLastOrder(null));
    expect(sessionStorage.getItem(LAST_ORDER_STORAGE_KEY)).toBeNull();
  });

  it('resetOrder clears the cart, customer form and last order (Req 7.6)', () => {
    window.history.pushState(null, '', '/?table=5');
    const { result } = setup();

    act(() => {
      result.current.addItem('creamy-tomato', { variantId: null, addOnIds: [] });
      result.current.setCustomer({ name: 'Rahul', phone: '9876543210', notes: 'Less spicy' });
      result.current.setLastOrder({ reference: 'CE-1842-K7Q', whatsappUrl: 'https://wa.me/1' });
    });
    act(() => result.current.resetOrder());

    expect(result.current.lines).toEqual([]);
    expect(result.current.summary).toEqual({ lines: [], itemCount: 0, orderTotal: 0 });
    expect(result.current.customer).toEqual({ name: '', phone: '', notes: '' });
    expect(result.current.lastOrder).toBeNull();
    expect(result.current.table).toBe('5');
    expect(sessionStorage.getItem(LAST_ORDER_STORAGE_KEY)).toBeNull();
    expect(JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? 'null').lines).toEqual([]);
  });

  it('uses the injected config', () => {
    const config = { ...restaurant, name: 'Test Eatery' };
    const { result } = renderHook(() => useOrder(), {
      wrapper: ({ children }) => <OrderProvider config={config}>{children}</OrderProvider>,
    });
    expect(result.current.config.name).toBe('Test Eatery');
    expect(result.current.menuIndex.has('creamy-tomato')).toBe(true);
  });
});
