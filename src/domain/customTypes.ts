// What the owner changes from /admin. Types only, with no imports, so the server can share them.

export interface CustomCategory {
  id: string;
  name: string;
  createdAt: number;
}

export interface CustomDish {
  id: string;
  name: string;
  /** Whole rupees. */
  price: number;
  categoryId: string;
  subcategoryId?: string;
  dietary: 'veg' | 'non-veg';
  description?: string;
  /** Id of an uploaded photo, served at /api/menu?photo=<id>. */
  photo?: string;
  createdAt: number;
}

/** The live data returned by /api/menu, on top of the menu in the config file. */
export interface LiveMenu {
  hidden: string[];
  categories: CustomCategory[];
  dishes: CustomDish[];
  /** Prices changed from /admin, keyed by `itemId`, or `itemId/variantId` for a priced variant. */
  prices: Record<string, number>;
}
