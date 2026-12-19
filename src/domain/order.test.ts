import { describe, expect, it } from 'vitest';
import { buildOrderMessage, createOrderReference, type OrderInput } from './order';
import type { CartSummary } from './types';

const REFERENCE_PATTERN = /^CE-\d{4}-[A-HJKMNP-Z2-9]{3}$/;

// 18 Dec 2026, 6:42 pm in Asia/Kolkata.
const placedAt = new Date('2026-12-18T18:42:00+05:30');

const summary: CartSummary = {
  lines: [
    {
      key: 'tandoori-momo|chicken|add-jhol',
      itemName: 'Tandoori Momo',
      variantName: 'Chicken',
      addOnNames: ['Add Jhol'],
      quantity: 2,
      unitPrice: 210,
      lineTotal: 420,
    },
    {
      key: 'hakka-noodles||chicken,egg',
      itemName: 'Hakka Noodles',
      variantName: null,
      addOnNames: ['Egg', 'Chicken'],
      quantity: 1,
      unitPrice: 160,
      lineTotal: 160,
    },
    {
      key: 'chocolate-brownie||',
      itemName: 'Chocolate Brownie',
      variantName: null,
      addOnNames: [],
      quantity: 1,
      unitPrice: 80,
      lineTotal: 80,
    },
  ],
  itemCount: 4,
  orderTotal: 660,
};

function input(overrides: Partial<OrderInput> = {}): OrderInput {
  return {
    restaurantName: 'The Click Eatery',
    reference: 'CE-1842-K7Q',
    placedAt,
    table: '5',
    summary,
    name: 'Rahul',
    phone: '9876543210',
    notes: 'Less spicy please',
    ...overrides,
  };
}

describe('createOrderReference', () => {
  it('uses the 24-hour Asia/Kolkata time and the safe alphabet', () => {
    expect(createOrderReference(placedAt, () => 0)).toBe('CE-1842-AAA');
    expect(createOrderReference(placedAt, () => 0.9999)).toBe('CE-1842-999');
  });

  it('shows midnight in Kolkata as 00 even when UTC is the previous day', () => {
    const midnightIst = new Date('2026-12-18T18:35:00Z'); // 00:05 IST on 19 Dec
    expect(createOrderReference(midnightIst, () => 0.5)).toMatch(/^CE-0005-/);
  });

  it('always matches the reference pattern, even for out-of-range random values', () => {
    for (const r of [0, 0.25, 0.5, 0.9999, 1, -1, Number.NaN]) {
      expect(createOrderReference(placedAt, () => r)).toMatch(REFERENCE_PATTERN);
    }
  });
});

describe('buildOrderMessage', () => {
  it('follows the design layout', () => {
    const lines = buildOrderMessage(input()).split('\n');

    expect(lines[0]).toBe('*New order - The Click Eatery*');
    expect(lines[1]).toBe('Order: CE-1842-K7Q');
    expect(lines[2]).toMatch(/^Time: 18 Dec 2026, 6:42\spm$/i);
    expect(lines.slice(3)).toEqual([
      'Table: 5',
      '',
      '2 x Tandoori Momo (Chicken) + Add Jhol = ₹420',
      '1 x Hakka Noodles + Egg, Chicken = ₹160',
      '1 x Chocolate Brownie = ₹80',
      '',
      '*Total: ₹660* (4 items)',
      '',
      'Name: Rahul',
      'Phone: 9876543210',
      'Note: Less spicy please',
    ]);
  });

  it('omits the optional lines and the customer block when no values exist', () => {
    const message = buildOrderMessage(
      input({ table: null, name: null, phone: '', notes: '   ' }),
    );
    const lines = message.split('\n');

    expect(message).not.toMatch(/^(Table|Name|Phone|Note):/m);
    expect(lines[3]).toBe('');
    expect(lines[lines.length - 1]).toBe('*Total: ₹660* (4 items)');
  });

  it('keeps only the customer lines that have values', () => {
    const lines = buildOrderMessage(input({ name: null, notes: null })).split('\n');
    expect(lines.slice(-2)).toEqual(['', 'Phone: 9876543210']);
  });

  it('uses the singular for one item', () => {
    const one: CartSummary = { lines: [summary.lines[2]], itemCount: 1, orderTotal: 80 };
    expect(buildOrderMessage(input({ summary: one }))).toContain('*Total: ₹80* (1 item)');
  });

  it('strips formatting characters and line breaks from customer text', () => {
    const message = buildOrderMessage(
      input({
        table: '*5*',
        name: '_Rahul_ ~K~',
        notes: '`No` onions\n\n*extra* sauce ',
      }),
    );

    expect(message).toContain('Table: 5');
    expect(message).toContain('Name: Rahul K');
    expect(message).toContain('Note: No onions extra sauce');
  });

  it('drops a customer line that is empty after sanitising', () => {
    const message = buildOrderMessage(input({ name: '***', phone: null, notes: null }));
    expect(message).not.toContain('Name:');
    expect(message.endsWith('*Total: ₹660* (4 items)')).toBe(true);
  });
});
