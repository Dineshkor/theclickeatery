import { describe, expect, it } from 'vitest';
import { restaurant } from '../config/restaurant';
import { buildMenuIndex, filterMenu, validateMenu } from './menu';
import type { Category } from './types';

const validMenu: Category[] = [
  {
    id: 'soups',
    name: 'Soups',
    items: [{ id: 'creamy-tomato', name: 'Creamy Tomato', basePrice: 80 }],
  },
  {
    id: 'momo',
    name: 'Momo',
    items: [
      {
        id: 'chicken-momo',
        name: 'Chicken Momo',
        basePrice: 150,
        variants: [
          { id: 'steam', name: 'Steam' },
          { id: 'potsticker', name: 'Potsticker' },
        ],
        addOns: [{ id: 'jhol', name: 'Add Jhol', price: 40 }],
      },
      {
        id: 'tandoori-momo',
        name: 'Tandoori Momo',
        variants: [
          { id: 'veg', name: 'Veg', price: 130 },
          { id: 'chicken', name: 'Chicken', price: 170 },
        ],
      },
    ],
  },
  {
    id: 'snacks',
    name: 'All Day Snacks',
    subcategories: [
      {
        id: 'veg-snacks',
        name: 'Vegetarian Snacks',
        items: [{ id: 'french-fries', name: 'French Fries', basePrice: 120 }],
      },
    ],
  },
];

function menuWith(item: Category['items']): Category[] {
  return [{ id: 'c', name: 'C', items: item }];
}

describe('validateMenu', () => {
  it('returns no errors for a valid menu', () => {
    expect(validateMenu(validMenu)).toEqual([]);
  });

  it('reports an item with no price', () => {
    const errors = validateMenu(menuWith([{ id: 'no-price', name: 'X' }]));
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('no-price');
  });

  it('reports an item with only unpriced variants and no basePrice', () => {
    const errors = validateMenu(
      menuWith([{ id: 'unpriced', name: 'X', variants: [{ id: 'a', name: 'A' }] }]),
    );
    expect(errors.some((e) => e.includes('unpriced') && e.includes('no price'))).toBe(true);
  });

  it('reports mixed priced and unpriced variants', () => {
    const errors = validateMenu(
      menuWith([
        {
          id: 'mixed',
          name: 'X',
          basePrice: 100,
          variants: [
            { id: 'a', name: 'A', price: 120 },
            { id: 'b', name: 'B' },
          ],
        },
      ]),
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('mixed');
    expect(errors[0]).toContain('mixes priced and unpriced');
  });

  it('reports a duplicate item id across categories and subcategories', () => {
    const menu: Category[] = [
      ...validMenu,
      {
        id: 'more',
        name: 'More',
        subcategories: [
          { id: 's', name: 'S', items: [{ id: 'creamy-tomato', name: 'Copy', basePrice: 1 }] },
        ],
      },
    ];
    const errors = validateMenu(menu);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('creamy-tomato');
  });

  it('reports duplicate variant and add-on ids within an item', () => {
    const errors = validateMenu(
      menuWith([
        {
          id: 'dupes',
          name: 'X',
          basePrice: 10,
          variants: [
            { id: 'v', name: 'V1' },
            { id: 'v', name: 'V2' },
          ],
          addOns: [
            { id: 'a', name: 'A1', price: 1 },
            { id: 'a', name: 'A2', price: 2 },
          ],
        },
      ]),
    );
    expect(errors).toHaveLength(2);
    expect(errors.some((e) => e.includes('dupes') && e.includes('variant id "v"'))).toBe(true);
    expect(errors.some((e) => e.includes('dupes') && e.includes('add-on id "a"'))).toBe(true);
  });

  it('reports negative and non-integer prices, naming the item and option', () => {
    const errors = validateMenu(
      menuWith([
        { id: 'neg', name: 'X', basePrice: -5 },
        { id: 'frac', name: 'Y', variants: [{ id: 'half', name: 'H', price: 12.5 }] },
        { id: 'bad-addon', name: 'Z', basePrice: 10, addOns: [{ id: 'extra', name: 'E', price: -1 }] },
      ]),
    );
    expect(errors).toHaveLength(3);
    expect(errors.some((e) => e.includes('neg') && e.includes('-5'))).toBe(true);
    expect(errors.some((e) => e.includes('frac') && e.includes('half'))).toBe(true);
    expect(errors.some((e) => e.includes('bad-addon') && e.includes('extra'))).toBe(true);
  });
});

describe('buildMenuIndex', () => {
  it('indexes every item, including subcategory items, by id', () => {
    const index = buildMenuIndex(validMenu);
    expect(index.size).toBe(4);
    expect(index.get('creamy-tomato')?.name).toBe('Creamy Tomato');
    expect(index.get('tandoori-momo')?.variants).toHaveLength(2);
    expect(index.get('french-fries')?.basePrice).toBe(120);
    expect(index.get('missing')).toBeUndefined();
  });
});

describe('filterMenu', () => {
  const realMenu = restaurant.menu;

  function itemNames(menu: Category[]): string[] {
    return menu.flatMap((c) => [
      ...(c.items ?? []).map((i) => i.name),
      ...(c.subcategories ?? []).flatMap((s) => s.items.map((i) => i.name)),
    ]);
  }

  it('returns the same menu array for an empty or whitespace-only query', () => {
    expect(filterMenu(realMenu, '')).toBe(realMenu);
    expect(filterMenu(realMenu, '   ')).toBe(realMenu);
  });

  it('matches all four momos case-insensitively and keeps category fields', () => {
    const result = filterMenu(realMenu, 'MoMo');
    expect(itemNames(result)).toEqual([
      'Chicken Momo',
      'Vegetarian Momo',
      'Tandoori Momo',
      'Afgani Momo',
    ]);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 'momo', name: 'Momo', note: 'Steam or Potsticker' });
  });

  it('trims the query and preserves config order across categories', () => {
    expect(itemNames(filterMenu(realMenu, '  PANEER '))).toEqual([
      'Paneer Skewers',
      'Kadhai Paneer',
      'Shahi Paneer',
    ]);
  });

  it('drops empty subcategories and categories', () => {
    const result = filterMenu(realMenu, 'fish');
    expect(result.map((c) => c.id)).toEqual(['all-day-snacks', 'protein-with-gravy']);

    const snacks = result[0];
    expect(snacks.items).toBeUndefined();
    expect(snacks.subcategories?.map((s) => s.id)).toEqual(['fish-snacks']);
    expect(snacks.subcategories?.[0].items).toHaveLength(5);

    expect(result[1].items?.map((i) => i.name)).toEqual(['Fish Curry']);
  });

  it('returns an empty array when nothing matches', () => {
    expect(filterMenu(realMenu, 'xyzzy')).toEqual([]);
  });

  it('does not mutate the input menu', () => {
    const before = JSON.stringify(validMenu);
    filterMenu(validMenu, 'fries');
    filterMenu(validMenu, 'momo');
    expect(JSON.stringify(validMenu)).toBe(before);
  });
});
