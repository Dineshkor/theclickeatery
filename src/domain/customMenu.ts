// Combines the menu in the config file with the dishes, categories and prices set from /admin.
// Pure TypeScript: no React or DOM imports.

import type { CustomCategory, CustomDish, LiveMenu } from './customTypes';
import type { Category, MenuItem } from './types';

export const EMPTY_LIVE_MENU: LiveMenu = { hidden: [], categories: [], dishes: [], prices: {} };

type Unknown = Record<string, unknown>;

const isObject = (value: unknown): value is Unknown => typeof value === 'object' && value !== null;

function isCategory(value: unknown): value is CustomCategory {
  return isObject(value) && typeof value.id === 'string' && typeof value.name === 'string';
}

function isDish(value: unknown): value is CustomDish {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.categoryId === 'string' &&
    Number.isInteger(value.price) &&
    (value.price as number) >= 0 &&
    (value.dietary === 'veg' || value.dietary === 'non-veg')
  );
}

/** Checks data from the server or the phone's cache. Malformed entries are dropped. */
export function parseLiveMenu(value: unknown): LiveMenu | null {
  if (!isObject(value) || !Array.isArray(value.hidden)) return null;
  return {
    hidden: value.hidden.filter((id): id is string => typeof id === 'string'),
    categories: Array.isArray(value.categories) ? value.categories.filter(isCategory) : [],
    dishes: Array.isArray(value.dishes) ? value.dishes.filter(isDish) : [],
    prices: isObject(value.prices)
      ? Object.fromEntries(
          Object.entries(value.prices).filter(
            (entry): entry is [string, number] => Number.isInteger(entry[1]) && (entry[1] as number) >= 0,
          ),
        )
      : {},
  };
}

/** A new dish offers the same note pop-up as the dishes already in its group. */
function toItem(dish: CustomDish, neighbour: MenuItem | undefined): MenuItem {
  return {
    id: dish.id,
    name: dish.name,
    basePrice: dish.price,
    dietary: dish.dietary,
    description: dish.description,
    image: dish.photo ? `/api/menu?photo=${encodeURIComponent(dish.photo)}` : undefined,
    customization: neighbour
      ? (neighbour.customization ?? (neighbour.containsSpices ? 'general' : undefined))
      : 'general',
  };
}

/** The menu with the prices changed from /admin applied. The input is never mutated. */
function withPrices(menu: Category[], prices: Record<string, number>): Category[] {
  if (Object.keys(prices).length === 0) return menu;

  const reprice = (item: MenuItem): MenuItem => ({
    ...item,
    basePrice: item.basePrice === undefined ? undefined : (prices[item.id] ?? item.basePrice),
    variants: item.variants?.map((variant) =>
      variant.price === undefined
        ? variant
        : { ...variant, price: prices[`${item.id}/${variant.id}`] ?? variant.price },
    ),
  });

  return menu.map((category) => ({
    ...category,
    items: category.items?.map(reprice),
    subcategories: category.subcategories?.map((sub) => ({ ...sub, items: sub.items.map(reprice) })),
  }));
}

/**
 * The config menu followed by the added categories, with added dishes at the end of their group
 * and changed prices applied. A new category with no dishes yet is kept, with an empty list.
 * The input is never mutated.
 */
export function mergeMenu(base: Category[], { categories, dishes, prices }: LiveMenu): Category[] {
  if (categories.length === 0 && dishes.length === 0) return withPrices(base, prices);

  const oldestFirst = (a: { createdAt: number }, b: { createdAt: number }) => a.createdAt - b.createdAt;
  const menu: Category[] = [
    ...base.map((category) => {
      const copy: Category = { ...category };
      if (category.items) copy.items = [...category.items];
      if (category.subcategories) {
        copy.subcategories = category.subcategories.map((sub) => ({ ...sub, items: [...sub.items] }));
      }
      return copy;
    }),
    ...[...categories].sort(oldestFirst).map(({ id, name }): Category => ({ id, name, items: [] })),
  ];

  for (const dish of [...dishes].sort(oldestFirst)) {
    const category = menu.find((c) => c.id === dish.categoryId);
    if (!category) continue;
    const items =
      category.subcategories?.find((sub) => sub.id === dish.subcategoryId)?.items ??
      (category.items ??= []);
    items.push(toItem(dish, items[0]));
  }

  return withPrices(menu, prices);
}
