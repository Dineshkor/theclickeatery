// Section icons for the menu, keyed by category and subcategory id from Restaurant_Config.
// Only the icon choice lives here; every label still comes from the config. Unknown ids
// (for example a category the owner adds later) get a generic cutlery icon.

import {
  CakeSlice,
  Coffee,
  CookingPot,
  CupSoda,
  Drumstick,
  Fish,
  Flame,
  Leaf,
  Popcorn,
  Salad,
  Soup,
  Sprout,
  Utensils,
  UtensilsCrossed,
  Wheat,
  type LucideIcon,
} from 'lucide-react';

const CATEGORY_ICONS: Readonly<Record<string, LucideIcon>> = {
  soups: Soup,
  salad: Salad,
  'all-day-snacks': Popcorn,
  'vegetarian-snacks': Leaf,
  'chicken-snacks': Drumstick,
  'fish-snacks': Fish,
  momo: CookingPot,
  'noodles-fried-rice': Utensils,
  'protein-with-gravy': Flame,
  'desi-carbs': Wheat,
  desserts: CakeSlice,
  beverages: Coffee,
  'hot-beverages': Coffee,
  'tea-selection': Sprout,
  'cold-beverages': CupSoda,
};

export const DEFAULT_CATEGORY_ICON: LucideIcon = UtensilsCrossed;

export function categoryIconFor(id: string): LucideIcon {
  return Object.prototype.hasOwnProperty.call(CATEGORY_ICONS, id)
    ? CATEGORY_ICONS[id]
    : DEFAULT_CATEGORY_ICON;
}

export function CategoryIcon({ id, className }: { id: string; className?: string }) {
  const Icon = categoryIconFor(id);
  return <Icon aria-hidden="true" focusable="false" className={className} />;
}
