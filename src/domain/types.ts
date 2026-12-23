// Domain types for The Click Eatery scan-to-order app.
// Pure TypeScript: no React or DOM imports.

/** A single-choice option for an item. When `price` is present it sets the item's price. */
export interface Variant {
  id: string;
  name: string;
  price?: number;
}

/** A multi-choice extra that adds its price to the item's unit price. */
export interface AddOn {
  id: string;
  name: string;
  price: number;
}

export interface MenuItem {
  /** Unique across the whole menu, kebab-case. */
  id: string;
  name: string;
  /** Short 2–4 word mood line shown below the dish name in the detail sheet. */
  tagline?: string;
  /** Concise appetizing description shown on cards and in the detail sheet. */
  description?: string;
  /** Public path to the dish photograph, e.g. "/images/menu/creamy-tomato.webp". */
  image?: string;
  /** Dietary tag used for veg/non-veg indicators and quick filtering. */
  dietary?: 'veg' | 'non-veg' | 'both';
  /** Marks dishes containing spices so tapping + opens the customization note & quick chips. */
  containsSpices?: boolean;
  /**
   * Optional customization popup preset when tapping +.
   * Dishes outside Desi Carbs and Desserts open the popup with matching note & preference chips.
   */
  customization?: 'spiced' | 'soup' | 'salad' | 'hot-drink' | 'cold-drink' | 'general';
  /** Required unless every variant has a price. */
  basePrice?: number;
  /** Single choice. */
  variants?: Variant[];
  /** Multi choice. */
  addOns?: AddOn[];
}

export interface Subcategory {
  id: string;
  name: string;
  items: MenuItem[];
}

export interface Category {
  id: string;
  name: string;
  note?: string;
  items?: MenuItem[];
  subcategories?: Subcategory[];
}

export interface RestaurantConfig {
  name: string;
  tagline: string;
  address: string;
  /** e.g. "8057093172" */
  contactPhone: string;
  /** Country code + number, digits only, e.g. "918800409053" */
  whatsappNumber: string;
  /** e.g. "https://clickeatery.vercel.app" (set after first deploy) */
  siteUrl: string;
  currencySymbol: '₹';
  menu: Category[];
}

export interface CartLine {
  key: string;
  itemId: string;
  variantId: string | null;
  addOnIds: string[];
  quantity: number;
}

export interface Selection {
  variantId: string | null;
  addOnIds: string[];
}

export interface SummaryLine {
  key: string;
  itemName: string;
  variantName: string | null;
  addOnNames: string[];
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface CartSummary {
  lines: SummaryLine[];
  itemCount: number;
  orderTotal: number;
}
