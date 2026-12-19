# Design Document: Scan to Order

## Overview

Scan to Order is a static single-page web app for The Click Eatery. A customer scans the QR code on their table, which opens `https://<site>/?table=5`. They browse the menu, choose variants and add-ons, adjust the cart, enter optional details, and tap **Place order on WhatsApp**. The app builds a formatted order message and opens `https://wa.me/918800409053?text=...`, which launches WhatsApp with the message ready. The customer presses Send.

The app runs entirely in the browser and is hosted on the Vercel Hobby plan. A separate `/qr` page prints one QR code per table.

### Key decisions

| Decision | Choice | Reason |
|---|---|---|
| Framework | React 19 + Vite + TypeScript | Chosen stack; fast static build, typed config catches menu mistakes |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite` | Chosen stack; no separate config file needed |
| Routing | React Router v7 (declarative mode) | Phone back button must move between Menu, Checkout and Confirmation instead of leaving the site |
| Order delivery | `wa.me` click-to-chat link | Free and needs no backend. The customer must press Send, which the confirmation screen explains |
| State | React context + `useReducer`, no state library | Two pieces of state (cart, checkout form); a library adds weight with no benefit |
| Cart persistence | `localStorage`, ids only, 3-hour expiry | Survives an accidental refresh; names and prices are always read fresh from config |
| Money | Whole rupees as integers | Every menu price is a whole rupee amount, so there is no floating-point rounding |
| QR codes | `qrcode.react` (`QRCodeSVG`) | Renders crisp SVG that prints well at any size |
| Icons | `lucide-react` | Consistent SVG icon set, tree-shaken |
| Fonts | Self-hosted via `@fontsource` | No third-party font request on slow mobile connections (Req 9.7) |
| Tests | Vitest + fast-check + Testing Library (jsdom) | Vitest shares Vite config; fast-check for property tests |
| Config check at build | `vite-node scripts/validate-config.ts` runs before `vite build` | Requirement 8.7 and 8.8 need a build failure, and Vercel runs `npm run build` |

## Architecture

```mermaid
flowchart LR
  QR[Table QR code] -->|"/?table=5"| App
  subgraph Browser[Customer phone browser]
    App[React app] --> Router
    Router --> MenuPage["/ Menu + Cart sheet"]
    Router --> CheckoutPage["/checkout"]
    Router --> SentPage["/order-sent"]
    Router --> QrPage["/qr (owner only)"]
    MenuPage & CheckoutPage & SentPage --> Ctx[OrderContext]
    Ctx --> Domain[Pure domain modules]
    Ctx <--> LS[(localStorage)]
    Domain --> Config[restaurant.ts config]
  end
  SentPage -->|"wa.me/918800409053?text=..."| WA[WhatsApp app]
  WA -->|customer taps Send| Staff[Restaurant WhatsApp 8800409053]
```

All business rules live in pure TypeScript modules under `src/domain/`, which have no React or DOM imports. Components render state and dispatch actions. This keeps the rules easy to property-test and keeps the Checkout screen and the WhatsApp message on the same calculation (Req 7.8).

### Customer flow

```mermaid
stateDiagram-v2
  [*] --> Menu: scan QR / open URL
  Menu --> Options: add item with variants or add-ons
  Options --> Menu: add to cart / close
  Menu --> CartSheet: tap cart bar
  CartSheet --> Menu: close
  CartSheet --> Checkout: Proceed
  Checkout --> CartSheet: Back
  Checkout --> OrderSent: Place order on WhatsApp (opens wa.me)
  OrderSent --> OrderSent: Resend
  OrderSent --> Menu: Start new order (cart cleared)
```

### Project structure

```
/
├─ index.html
├─ vercel.json                  # SPA rewrite to index.html
├─ package.json
├─ vite.config.ts               # react + tailwind plugins, vitest config
├─ tsconfig.json
├─ README.md
├─ scripts/
│  └─ validate-config.ts        # runs validateMenu, exits 1 on errors
└─ src/
   ├─ main.tsx
   ├─ App.tsx                   # routes
   ├─ index.css                 # Tailwind import, theme tokens, print styles
   ├─ config/
   │  └─ restaurant.ts          # Restaurant_Config (the only file the owner edits)
   ├─ domain/
   │  ├─ types.ts
   │  ├─ menu.ts                # validateMenu, buildMenuIndex, filterMenu
   │  ├─ pricing.ts             # unitPrice, lineTotal, summarizeCart, formatINR
   │  ├─ selection.ts           # isSelectionValid, needsOptions
   │  ├─ cart.ts                # lineKey, cartReducer
   │  ├─ storage.ts             # serializeCart, restoreCart
   │  ├─ table.ts               # parseTable, resolveTable
   │  ├─ customer.ts            # clampText, validatePhone
   │  ├─ order.ts               # createOrderReference, buildOrderMessage
   │  ├─ whatsapp.ts            # isValidWhatsAppNumber, buildWhatsAppUrl
   │  └─ qr.ts                  # validateTableCount, buildTableUrls
   ├─ state/
   │  └─ OrderContext.tsx       # cart reducer, table, customer form, last order, persistence
   ├─ components/
   │  ├─ Header.tsx
   │  ├─ CategoryNav.tsx
   │  ├─ SearchBar.tsx
   │  ├─ MenuSection.tsx
   │  ├─ MenuItemRow.tsx
   │  ├─ OptionsSheet.tsx
   │  ├─ CartBar.tsx
   │  ├─ CartSheet.tsx
   │  ├─ QuantityStepper.tsx
   │  ├─ OrderSummary.tsx       # shared by CartSheet and Checkout
   │  └─ BottomSheet.tsx        # accessible dialog primitive
   └─ pages/
      ├─ MenuPage.tsx
      ├─ CheckoutPage.tsx
      ├─ OrderSentPage.tsx
      └─ QrGeneratorPage.tsx
```

## Components and Interfaces

### Domain module signatures

```ts
// table.ts
const TABLE_PATTERN = /^[A-Za-z0-9-]{1,10}$/;
export function parseTable(raw: string | null): string | null;
export function resolveTable(urlRaw: string | null, restored: string | null): string | null;
// URL value wins when valid (Req 5.14); otherwise restored value; otherwise null (Req 1.3)

// qr.ts
export type CountResult = { ok: true; count: number } | { ok: false; error: string };
export function validateTableCount(input: string): CountResult;      // whole number 1..100
export function buildTableUrls(siteUrl: string, count: number): { table: string; url: string }[];

// menu.ts
export function validateMenu(menu: Category[]): string[];            // [] when valid
export function buildMenuIndex(menu: Category[]): Map<string, MenuItem>;
export function filterMenu(menu: Category[], query: string): Category[];
// Case-insensitive substring on item name; trims query; drops empty subcategories/categories;
// preserves config order. Empty query returns the menu unchanged.

// selection.ts
export interface Selection { variantId: string | null; addOnIds: string[] }
export function needsOptions(item: MenuItem): boolean;               // has variants or add-ons
export function isSelectionValid(item: MenuItem, sel: Selection): boolean;
// valid iff (item has variants ? variantId is one of them : variantId === null)
//       and every addOnId belongs to item.addOns, with no duplicates

// pricing.ts
export function unitPrice(item: MenuItem, sel: Selection): number;
export function formatINR(amount: number): string;                   // 1250 -> "₹1,250" (en-IN grouping)
export interface SummaryLine {
  key: string; itemName: string; variantName: string | null; addOnNames: string[];
  quantity: number; unitPrice: number; lineTotal: number;
}
export interface CartSummary { lines: SummaryLine[]; itemCount: number; orderTotal: number }
export function summarizeCart(lines: CartLine[], index: Map<string, MenuItem>): CartSummary;

// cart.ts
export const MAX_QTY = 20;
export function lineKey(itemId: string, sel: Selection): string;    // `${itemId}|${variantId ?? ''}|${sorted addOnIds}`
export type CartAction =
  | { type: 'add'; itemId: string; selection: Selection }
  | { type: 'increment'; key: string }
  | { type: 'decrement'; key: string }
  | { type: 'remove'; key: string }
  | { type: 'clear' }
  | { type: 'hydrate'; lines: CartLine[] };
export function cartReducer(state: CartLine[], action: CartAction): CartLine[];

// storage.ts
export const CART_STORAGE_KEY = 'clickeatery.cart.v1';
export const CART_TTL_MS = 3 * 60 * 60 * 1000;
export function serializeCart(lines: CartLine[], table: string | null, savedAt: number): string;
export function restoreCart(raw: string | null, now: number, index: Map<string, MenuItem>):
  { lines: CartLine[]; table: string | null };
// Never throws. Returns empty on null, corrupt JSON, wrong version, or age >= TTL (Req 5.13).
// Drops lines whose item, variant or add-ons are missing from the index (Req 5.12).

// customer.ts
export const NAME_MAX = 50;
export const NOTES_MAX = 200;
export function clampText(value: string, max: number): string;     // slices to max chars (by code point)
export type PhoneResult = { ok: true; value: string | null } | { ok: false; error: string };
export function validatePhone(raw: string): PhoneResult;
// Strips spaces and hyphens, then accepts '', /^(\+91|0)?[6-9]\d{9}$/.
// '' -> { ok: true, value: null }; valid -> { ok: true, value: '<10 digits>' }

// order.ts
export function createOrderReference(now: Date, random: () => number): string;   // "CE-1842-K7Q"
export interface OrderInput {
  restaurantName: string; reference: string; placedAt: Date; table: string | null;
  summary: CartSummary; name: string | null; phone: string | null; notes: string | null;
}
export function buildOrderMessage(input: OrderInput): string;

// whatsapp.ts
export function isValidWhatsAppNumber(n: string): boolean;          // /^\d{10,15}$/
export function buildWhatsAppUrl(number: string, message: string): string;
// `https://wa.me/${number}?text=${encodeURIComponent(message)}`
```

`createOrderReference` produces `CE-HHMM-XXX`. `HHMM` is the local time in Asia/Kolkata and `XXX` is three characters from an alphabet that leaves out the look-alikes 0, O, 1, I and L. Taking `random` as a parameter keeps the function deterministic under test.

### Order message format

`buildOrderMessage` produces plain text using WhatsApp `*bold*` markup. The example below is for table 5:

```
*New order - The Click Eatery*
Order: CE-1842-K7Q
Time: 18 Dec 2026, 6:42 pm
Table: 5

2 x Tandoori Momo (Chicken) + Add Jhol = ₹420
1 x Hakka Noodles + Egg, Chicken = ₹160
1 x Chocolate Brownie = ₹80

*Total: ₹660* (4 items)

Name: Rahul
Phone: 9876543210
Note: Less spicy please
```

- The `Table`, `Name`, `Phone` and `Note` lines appear only when a value exists.
- Item lines come from `summarizeCart`. The Checkout screen renders the same `CartSummary` object, so the two cannot disagree (Req 7.8).
- The time is formatted with `Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata' })`.
- User-entered text has `*`, `_`, `~` and backticks removed so a customer cannot break the message formatting.

### State: `OrderContext`

```ts
interface OrderState {
  lines: CartLine[];
  table: string | null;
  customer: { name: string; phone: string; notes: string };
  lastOrder: { reference: string; whatsappUrl: string } | null;
}
```

- **Initialisation.** The provider calls `restoreCart(localStorage[CART_STORAGE_KEY], Date.now(), index)` and then `resolveTable(searchParams.get('table'), restored.table)`. It removes the `table` parameter from the address bar with `history.replaceState`, so a shared link does not carry another table's number.
- **Persistence.** An effect writes `serializeCart(lines, table, Date.now())` whenever `lines` or `table` changes (Req 5.10). Any `localStorage` exception is caught, and the app keeps working with in-memory state.
- **Last order.** `lastOrder` is mirrored to `sessionStorage`, so Resend still works if the tab reloads after the customer returns from WhatsApp.
- **Customer form.** The customer form lives in context instead of the Checkout page, so Back to the cart and returning to Checkout keeps what the customer typed (Req 6.10).

### Pages and components

- **Header.** Shows the restaurant name, tagline and address from config, plus a table badge when a table number is stored (Req 1.4, 1.5).
- **CategoryNav.** A horizontal, scrollable bar fixed under the header with one chip per category. Tapping a chip calls `scrollIntoView({ behavior })`, where `behavior` is `'auto'` under reduced motion. An `IntersectionObserver` watches each section and highlights the one in view (Req 3.4 to 3.6).
- **SearchBar.** A labelled search input. MenuPage renders `filterMenu(menu, query)`. When the result is empty it shows "No dishes found for '…'" with a clear button (Req 3.7, 3.8).
- **MenuItemRow.**
  - For an item with priced variants, the row shows each variant price, for example "Veg ₹130 · Chicken ₹170" (Req 3.3).
  - Each row has an **Add** button. For items where `needsOptions` is true, it opens the OptionsSheet (Req 4.1). For other items, it dispatches `add` directly (Req 4.5).
  - Once the item is in the cart, a simple item shows a QuantityStepper. An item with options shows its total quantity across cart lines.
- **OptionsSheet.** A bottom sheet showing the variants as a radio group (required) and the add-ons as checkboxes. The live unit price comes from `unitPrice`. **Add to cart** stays disabled until `isSelectionValid` is true (Req 4.2 to 4.4).
- **CartBar.** Fixed to the bottom of the screen and shown only when the cart has items. It shows "{n} items · ₹{total}" and **View cart** (Req 5.7, 5.8).
- **CartSheet.** Shows OrderSummary with a stepper and a remove button per line, plus **Proceed**, which is disabled when the cart is empty.
- **CheckoutPage.**
  - If the cart is empty, it redirects to `/`.
  - It shows OrderSummary in read-only mode, the item count and total, and the table badge (Req 6.1 to 6.4).
  - The form has optional **Name** (`maxLength` 50), optional **Phone** (`inputMode="tel"`), and optional **Special instructions** (`maxLength` 200). `clampText` is applied as well (Req 6.5, 6.6, 6.9).
  - Phone errors appear on blur and on submit. **Place order** is disabled while `validatePhone` returns an error (Req 6.7, 6.8).
  - **Back** calls `navigate('/', { state: { openCart: true } })` (Req 6.10).
- **Place order handler.** The handler runs synchronously inside the click event, so pop-up blockers allow `window.open`:
  1. `ref = createOrderReference(new Date(), Math.random)`
  2. `msg = buildOrderMessage(...)`
  3. `url = buildWhatsAppUrl(config.whatsappNumber, msg)`
  4. `const w = window.open(url, '_blank')`. If `w` is null, it falls back to `location.assign(url)`.
  5. Store `lastOrder`, then `navigate('/order-sent')` (Req 7.1 to 7.4).
- **Invalid WhatsApp number.** If `isValidWhatsAppNumber(config.whatsappNumber)` is false, **Place order** is disabled and a notice says "Online ordering is unavailable right now. Please order with our staff." (Req 7.7).
- **OrderSentPage.**
  - Shows the heading "Almost done! Tap Send in WhatsApp", the order reference, and the order summary.
  - **Resend on WhatsApp** reopens `lastOrder.whatsappUrl`.
  - **Start new order** dispatches `clear`, resets the customer form, clears `lastOrder`, and navigates to `/` (Req 7.4 to 7.6). The cart is kept until that point (Req 7.5).
- **QrGeneratorPage (`/qr`).**
  - Has a number input for the table count. `validateTableCount` controls whether the grid renders (Req 2.1, 2.5).
  - Shows a grid of cards, each with a `QRCodeSVG` of the table URL, the restaurant name and "Table N" (Req 2.2, 2.3).
  - **Print** calls `window.print()`. A print stylesheet hides everything except the cards and lays them out in a 2×3 grid on A4 (Req 2.4).
  - No customer screen links to `/qr` (Req 2.6). The page sets `<meta name="robots" content="noindex">`.
- **BottomSheet.** Built on the native `<dialog>` element with `showModal()`, which gives focus trapping, Escape to close and `aria-modal` for free (Req 9.5).

### Visual design

The look follows the printed menu: cream paper, deep forest green ink, thin rule lines and the mountain motif. I ran the UI design guide, which suggested a red and gold palette with Playfair Display SC and Karla. I kept Karla for body text and replaced the palette and heading font to match the brand on the printed menu.

| Token | Value | Use |
|---|---|---|
| `paper` | `#FAF6EC` | Page background |
| `card` | `#FFFFFF` | Sheets, cart bar |
| `ink` | `#1C2420` | Body text (contrast 15.6:1 on paper) |
| `muted` | `#4A564F` | Secondary text (7.4:1 on paper) |
| `forest` | `#1F4D33` | Primary buttons, active chip, headings (9.4:1 on paper) |
| `forest-hover` | `#173B27` | Button hover |
| `line` | `#D9D2BF` | Dividers and borders |
| `danger` | `#B42318` | Validation messages (6.2:1 on white) |

- **Headings:** Josefin Sans 700, uppercase, with letter spacing, close to the printed "THE CLICK EATERY" lettering.
- **Body and UI:** Karla 400/500/700 at a 16 px base size, so iOS does not zoom into inputs.
- **Prices:** tabular numbers (`font-variant-numeric: tabular-nums`) so prices line up in a column.
- **Interaction:** every button has a minimum size of 44×44 px, `cursor-pointer`, a 150–200 ms colour transition, and a visible `focus-visible` 2 px forest outline (Req 9.2, 9.5).
- **Motion:** sheets slide in over 200 ms, wrapped in `motion-safe:` so they don't animate under reduced motion (Req 9.6).
- **Images:** the mountain line art in the header is a small inline SVG. There are no food photos, which keeps the first load small (Req 9.7).
- **Layout:** a single column, `max-w-2xl` and centred. The page has bottom padding equal to the cart bar height, so the last item is never hidden behind the bar.

### Premium refresh: "mountain lodge"

This refresh replaces the plain first version above while keeping the brand. The goal is something like a mountain lodge menu card: cream paper, deep forest, a little brass, and type with character.

- **Hero header:** a full-width deep forest (`pine` `#14301F`) band with a fine grain overlay (an inline SVG noise filter at low opacity) and the mountain and pine line art in brass. Under it are the restaurant name in Fraunces, the tagline as small letter-spaced Josefin Sans caps separated by brass dots, the address, and a brass-outlined "Table N" pill. The bottom edge is a soft mountain-ridge SVG silhouette that fades into the paper colour.
- **New tokens:**
  - `pine` `#14301F`, the hero and cart bar background.
  - `brass` `#A8803F`, decorative only: rules, icons and dots. It is never used for body text on paper.
  - `brass-light` `#D9BC85`, for text on pine.
  - `paper-deep` `#F3ECDC`, for section bands and hover states.
  - The existing tokens stay. Every text pairing must still be at least 4.5:1 (Req 9.3).
- **Typography:**
  - **Fraunces** (variable, self-hosted with `@fontsource-variable/fraunces`) for the restaurant name, section titles and sheet titles.
  - **Josefin Sans** caps with wide tracking for small "eyebrow" labels such as subcategory names and "Table".
  - **Karla** stays for body text and UI.
- **Section headers:** the order is a lucide icon in a brass-ringed circle (Soup, Salad, Drumstick, Fish, Wheat, CakeSlice, Coffee, CupSoda and similar), then the Fraunces title, then a thin brass rule with a small leaf or diamond ornament like the printed menu. The icon map lives in one component file and is keyed by category id, with a default icon for unknown ids. The menu text itself still comes only from the config.
- **Item rows:** the dish name and price are joined by a dotted leader line like the printed menu, with tabular figures and the price in forest semibold. Option hints go in small muted text. The Add button is a refined pill with a forest outline that fills on hover and press. There is no layout shift; transitions are 200 ms colour and shadow only.
- **Cards:** the cards are warm white with a soft layered shadow (`0 1px 2px` plus `0 8px 24px` in pine at low alpha) and a 1 px `line` border.
- **Category bar:** the bar is frosted paper (`bg-paper/85 backdrop-blur`) with icon and label chips. The active chip is pine with brass-light text.
- **Cart bar:** the bar floats inset from the screen edges (`bottom-3 inset-x-3`, rounded-2xl) on pine. It has a brass count badge and a short "pop" on the badge when the count changes. The pop is motion-safe only.
- **Sheets, checkout and confirmation:** these use the same language: Fraunces titles, brass rules, pine primary buttons and generous spacing. The confirmation screen has a large brass-ringed send icon and the order reference set like a ticket stub, with a dashed perforation.
- **Motion:** on load, sections fade up with a staggered `animation-delay` of 40–60 ms per section. Everything is wrapped in `motion-safe`. Scale transforms are not used on hover.
- **Performance:** Fraunces is the only new font. It loads one variable weight range, Latin subset only, with `font-display: swap`. The JS budget is unchanged (Req 9.7).

## Data Models

```ts
export interface Variant { id: string; name: string; price?: number }   // price present => price-setting
export interface AddOn { id: string; name: string; price: number }
export interface MenuItem {
  id: string;                 // unique across the whole menu, kebab-case
  name: string;
  basePrice?: number;         // required unless every variant has a price
  variants?: Variant[];       // single choice
  addOns?: AddOn[];           // multi choice
}
export interface Subcategory { id: string; name: string; items: MenuItem[] }
export interface Category {
  id: string; name: string; note?: string;
  items?: MenuItem[]; subcategories?: Subcategory[];
}
export interface RestaurantConfig {
  name: string; tagline: string; address: string;
  contactPhone: string;       // "8057093172"
  whatsappNumber: string;     // "918800409053"
  siteUrl: string;            // e.g. "https://clickeatery.vercel.app" (set after first deploy)
  currencySymbol: '₹';
  menu: Category[];
}
export interface CartLine { key: string; itemId: string; variantId: string | null; addOnIds: string[]; quantity: number }
interface StoredCart { v: 1; savedAt: number; table: string | null; lines: Omit<CartLine, 'key'>[] }
```

`validateMenu` rejects the following:

- an item with neither `basePrice` nor priced variants (Req 8.7)
- an item that mixes priced and unpriced variants
- duplicate item ids anywhere in the menu (Req 8.8)
- duplicate variant or add-on ids within an item
- negative or non-integer prices

Each error message names the offending id.

### Menu data (Restaurant_Config)

The config defines two shared add-on lists and reuses them across items:

- `momoAddOns`: Add Jhol ₹40.
- `noodleAddOns`: Egg ₹20, Paneer ₹30, Chicken ₹40.

| Category | Item | Price / Variants | Add-ons |
|---|---|---|---|
| Soups | Creamy Tomato | 80 | |
| | Manchow | 70 | |
| Salad | Assorted Vegetable Salad | 90 | |
| | Seasonal Fruit Salad | 200 | |
| | Chicken Salad | 160 | |
| All Day Snacks › Vegetarian Snacks | Masala Peanut Chaat 120, Crunchy Corns 140, Spring Rolls 130, Manchurian Balls 180, French Fries 120, Paneer Skewers 250, Cheese Chilli 250 | | |
| All Day Snacks › Chicken Snacks | Crispy Fried Chicken 280, Schezwan Chilli Chicken 260, Murgh Tandoori 280, Chicken Tikka 320, Afgani Chicken 300 | | |
| All Day Snacks › Fish Snacks | Fish & Chips 350, Chilli Fish 350, Tawa Fish 320, Grilled Fish 350, Fish Tikka 350 | | |
| Momo (note: "Steam or Potsticker") | Chicken Momo | base 150; variants Steam / Potsticker | momoAddOns |
| | Vegetarian Momo | base 100; variants Steam / Potsticker | momoAddOns |
| | Tandoori Momo | Veg 130 / Chicken 170 | momoAddOns |
| | Afgani Momo | Veg 140 / Chicken 180 | momoAddOns |
| Noodles & Fried Rice | Street Style Chowmein / Fried Rice | base 80; variants Chowmein / Fried Rice | noodleAddOns |
| | Hakka Noodles | 100 | noodleAddOns |
| | Burnt Chilli Garlic Noodles / Fried Rice | base 130; variants Noodles / Fried Rice | noodleAddOns |
| Protein with Gravy | Kadhai Paneer 250, Shahi Paneer 280, Butter Chicken 380, Kadhai Chicken 360, Chicken Tikka Masala 450, Fish Curry 390, Mutton Rogan Josh 450 | | |
| Desi Carbs | Tawa Roti 15, Tandoori Roti 20, Lachha Paratha 35, Plain Naan 35, Garlic Naan 65, Plain Rice Bowl 70, Basmati Rice Bowl 120 | | |
| Desserts | Chocolate Brownie 80, Pastry 60, Chocolate Mousse 40 | | |
| Beverages › Hot Beverages | Latte 60, Cappuccino 60, Americano 30, Espresso 30, Instant Coffee 50, Hot Chocolate 90 | | |
| Beverages › Tea Selection | Masala Chai 50, Black Tea 30, Lemon Tea 50, Mint Tea 30, Green Tea 30 | | |
| Beverages › Cold Beverages | Fresh Lemonade 60, Virgin Mojito 80, Banana Shake 100, Lassi 70 | | |
| | Frappe / Iced Coffee | base 80; variants Frappe / Iced Coffee | |

With the beverage menu (Req 8.9) the config has 62 items. "Frappe / Iced Coffee" follows the same pattern as "Street Style Chowmein / Fried Rice": one item at one price with an unpriced choice.

The printed menu's "Steam or Potsticker" note for momos is modelled as an unpriced variant on Chicken Momo and Vegetarian Momo. Tandoori and Afgani momos are their own styles, so I assumed the steam/potsticker choice doesn't apply to them.

## Error Handling

| Situation | Behaviour |
|---|---|
| `table` parameter invalid or missing | Ignored. The restored table is used if there is one, otherwise no table (Req 1.3) |
| `localStorage` unavailable (private mode, quota) | Reads and writes are wrapped in try/catch. The cart works in memory for the session |
| Stored cart corrupt, wrong version, or expired | Discarded silently. The app starts with an empty cart (Req 5.13) |
| Stored line references a removed dish or option | That line is dropped on restore (Req 5.12) |
| Customer adds beyond 20 of one line | The quantity stays at 20, the + button is disabled, and a polite live-region message says "Maximum 20 per item" |
| Invalid phone | An inline error linked by `aria-describedby`, and Place order is disabled (Req 6.7) |
| `/checkout` opened with an empty cart | Redirects to `/` |
| `/order-sent` opened with no `lastOrder` | Redirects to `/` |
| Pop-up blocked when opening WhatsApp | Falls back to `location.assign(url)` |
| WhatsApp not installed | `wa.me` shows WhatsApp's own web page with "Continue to chat" or opens WhatsApp Web. The confirmation screen shows the restaurant number 8800409053 as a fallback |
| Config WhatsApp number invalid | Place order is disabled and an "order with staff" notice is shown (Req 7.7) |
| Menu config invalid | `validate-config.ts` prints every error and exits with code 1, so the Vercel build fails and the live site keeps the last good version (Req 8.7, 8.8) |
| Unknown route | Vercel's rewrite serves `index.html`, and React Router's catch-all redirects to `/` (Req 10.4, 10.5) |

## Deployment

`vercel.json`:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

`package.json` scripts:

```json
{
  "dev": "vite",
  "validate-config": "vite-node scripts/validate-config.ts",
  "build": "tsc -b && npm run validate-config && vite build",
  "test": "vitest --run",
  "preview": "vite preview"
}
```

Vercel detects Vite automatically. The build command is `npm run build` and the output directory is `dist`.

The deployment steps are:

1. Push the repo to GitHub and import it in Vercel.
2. After the first deploy, put the assigned `*.vercel.app` URL, or a custom domain, into `siteUrl`.
3. Redeploy.
4. Print the QR codes from `/qr`.

The README covers these steps, how to change the WhatsApp number, and how to edit prices (Req 10.6).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system. Properties connect human-readable specifications to machine-verifiable correctness guarantees.*

All properties are tested with **fast-check** under Vitest, with `numRuns: 100` or more. Generators produce random menus (categories, subcategories, items with or without priced or unpriced variants and add-ons, integer prices 0–2000), random selections that are valid for a generated item, and random sequences of cart actions.

### Property 1: Table resolution

*For any* string `u` (or null) and any restored value `r` (a valid table or null), `resolveTable(u, r)` equals `u` when `u` matches `^[A-Za-z0-9-]{1,10}$`, and otherwise equals `r`. `parseTable(u)` equals `u` for matching strings and `null` for all others.

**Validates: Requirements 1.2, 1.3, 5.14**

### Property 2: QR table URL round trip

*For any* site URL and any count `n` from 1 to 100, `buildTableUrls(siteUrl, n)` returns exactly `n` entries for tables `"1"` to `"n"` in order. Parsing each entry's URL gives the site URL's origin and path, and `parseTable(searchParams.get('table'))` returns that entry's table number.

**Validates: Requirements 2.1, 2.2**

### Property 3: Table count validation

*For any* input string, `validateTableCount` returns `ok: true` with the parsed count only when the trimmed string is a whole number from 1 to 100. It returns `ok: false` for every other string, including decimals, negatives, 0, numbers above 100, empty strings and non-numeric text.

**Validates: Requirements 2.5**

### Property 4: Rupee formatting round trip

*For any* integer amount from 0 to 10,000,000, `formatINR(amount)` starts with `₹`, and removing `₹` and the commas then parsing gives back `amount`.

**Validates: Requirements 3.2**

### Property 5: Search filter matches the reference model

*For any* generated menu and query string, the items in `filterMenu(menu, query)`, flattened in order, equal the items in the menu, flattened in order, whose `name.toLowerCase()` includes `query.trim().toLowerCase()`. No empty category or subcategory remains in the result.

**Validates: Requirements 3.7**

### Property 6: Selection validity

*For any* generated item and selection, `isSelectionValid(item, sel)` is true exactly when both of these hold:

- `variantId` is one of the item's variant ids, or the item has no variants and `variantId` is null.
- `addOnIds` is a duplicate-free subset of the item's add-on ids, of any size including zero.

**Validates: Requirements 4.2, 4.3**

### Property 7: Unit price formula

*For any* generated item and valid selection, `unitPrice(item, sel)` equals the selected variant's price (or `basePrice` when the variants are unpriced or absent) plus the sum of the selected add-ons' prices. It does not change when `addOnIds` is reordered.

**Validates: Requirements 4.6**

### Property 8: Identical selections merge

*For any* sequence of `add` actions over generated items and valid selections, the resulting cart has exactly one line per distinct `lineKey`. Selections that differ only in add-on order produce the same key.

**Validates: Requirements 5.1, 5.2**

### Property 9: Cart reducer matches the reference model

*For any* sequence of `add`, `increment`, `decrement`, `remove` and `clear` actions, `cartReducer` produces the same cart as a simple reference model, a `Map<key, qty>` that applies the same rules. In every resulting state, every quantity is between 1 and 20.

**Validates: Requirements 5.3, 5.4, 5.5, 5.6**

### Property 10: Totals invariant

*For any* generated cart, `summarizeCart` gives these results:

- `lineTotal = unitPrice × quantity` for every line
- `orderTotal` equals the sum of the line totals
- `itemCount` equals the sum of the quantities

**Validates: Requirements 5.9**

### Property 11: Cart storage round trip

*For any* generated cart, table value and save time `t`, and any `now` with `t <= now < t + 3h`, `restoreCart(serializeCart(lines, table, t), now, index)` returns the same lines and table.

**Validates: Requirements 5.11**

### Property 12: Stale references are dropped

*For any* stored cart whose lines use a random mix of existing and non-existing item, variant and add-on ids, `restoreCart` returns exactly the lines whose ids all exist in the index, in their original order.

**Validates: Requirements 5.12**

### Property 13: Expired or corrupt storage is discarded

*For any* stored cart restored at `now >= savedAt + 3h`, and *for any* arbitrary string as raw input (random text, wrong JSON shapes, wrong version), `restoreCart` returns an empty cart with a null table and does not throw.

**Validates: Requirements 5.13**

### Property 14: Text fields are length-limited

*For any* string `s` and limit `max` from {50, 200}, `clampText(s, max)` has at most `max` code points and is a prefix of `s`. When `s` already fits, the result equals `s`.

**Validates: Requirements 6.5, 6.9**

### Property 15: Phone validation

*For any* generated valid number (a first digit from 6 to 9, nine more digits, an optional `+91` or `0` prefix, and random spaces or hyphens inserted), `validatePhone` returns `ok: true` with the 10 bare digits. *For any* generated invalid number (wrong first digit, wrong length, letters, or another country code), it returns `ok: false`. The empty string returns `ok: true` with `null`.

**Validates: Requirements 6.7**

### Property 16: Order message is complete and matches checkout

*For any* generated cart summary, reference, date, optional table, optional name, phone and notes, `buildOrderMessage` produces a message with these properties:

- It contains the restaurant name and the reference.
- For each summary line, in order, it contains a line with the quantity, item name, variant name (if any), add-on names (if any) and `formatINR(lineTotal)`.
- It contains `formatINR(orderTotal)` and the item count.
- It contains the `Table:`, `Name:`, `Phone:` and `Note:` lines exactly when the matching value is non-empty.

`createOrderReference` output always matches `^CE-\d{4}-[A-HJKMNP-Z2-9]{3}$`.

**Validates: Requirements 7.1, 7.2, 7.8**

### Property 17: WhatsApp URL round trip

*For any* valid WhatsApp number and any Unicode message (including `₹`, `&`, `#`, `?`, `+`, newlines and emoji), `buildWhatsAppUrl(number, message)` parses as a URL with host `wa.me` and path `/{number}`, and its `text` search parameter equals `message` exactly.

**Validates: Requirements 7.3**

### Property 18: WhatsApp number validation

*For any* string, `isValidWhatsAppNumber` is true exactly when the string has only ASCII digits and is 10 to 15 characters long.

**Validates: Requirements 7.7**

### Property 19: Menu validation detects missing prices and duplicate ids

*For any* generated valid menu, `validateMenu` returns no errors. For a copy of it with injected faults (one item's `basePrice` removed while its variants are unpriced, or one item id copied onto another item), `validateMenu` returns at least one error, and that error contains the faulty item's id.

**Validates: Requirements 8.7, 8.8**

## Testing Strategy

### Property-based tests

The library is **fast-check** with Vitest. There is one test per property above, each with `numRuns >= 100`. Each test carries a tag comment, for example `// Feature: scan-to-order, Property 9: Cart reducer matches the reference model`. Generators live in `src/domain/__tests__/arbitraries.ts` and are shared across tests.

### Example and component tests

These use Vitest, Testing Library and jsdom:

- **Rendering:**
  - The Menu is the first screen.
  - The header shows the name, tagline, address and table badge (1.1, 1.4, 1.5).
  - The real config renders every category and item in order (3.1).
  - Tandoori Momo shows both variant prices (3.3).
  - The cart bar shows the count and total, and is hidden when the cart is empty (5.7, 5.8).
  - Checkout shows the line details, totals, table and form fields (6.2 to 6.4, 6.6).
- **Interaction:**
  - Tapping a category chip calls `scrollIntoView` (3.5).
  - A mocked `IntersectionObserver` drives the active chip (3.6).
  - The "no dishes found" message appears (3.8).
  - The options sheet opens for Tandoori Momo, and Add stays disabled until a variant is picked (4.1).
  - The live price appears in the sheet (4.4).
  - Creamy Tomato is added directly (4.5).
  - Proceed opens Checkout and Back keeps the form values (6.1, 6.10).
  - Place order stays enabled with empty details (6.8).
  - Place order calls a `window.open` spy with the wa.me URL, then shows the confirmation (7.4).
  - Resend reopens the same URL and the cart is unchanged (7.5).
  - Start new order clears everything (7.6).
  - An invalid config number disables Place order (7.7).
- **QR page:**
  - Entering 3 renders 3 cards labelled Table 1 to 3 (2.1, 2.3).
  - The print button calls a `window.print` spy (2.4).
  - An invalid count shows the validation message (2.5).
  - No customer page contains a link to `/qr` (2.6).
- **Persistence integration:** after dispatching an add, the cart is written to a stubbed `localStorage` (5.10).
- **Config snapshot:** a test checks the real config against an expected list of every printed menu name and price (8.2). It also asserts `whatsappNumber === '918800409053'`, `contactPhone === '8057093172'`, and that "Chocolate Mousse" is present (8.3 to 8.5). `validateMenu(realMenu)` must return `[]`.
- **Accessibility:** `vitest-axe` runs on the Menu, Options sheet, Checkout and QR pages and expects no violations, which covers labels, accessible names and contrast (9.3, 9.4).
- **Smoke:** `npm run build` succeeds and `dist/` contains only static assets (10.1). A test reads `vercel.json` and checks the rewrite rule (10.4).

### Manual checks before launch

These are listed in the README:

- **Responsive layout:** In Chrome DevTools, check widths 320, 375, 768, 1024 and 1440 px for horizontal scroll (9.1). Check that buttons are at least 44 px (9.2).
- **Keyboard and screen reader:** Tab through the full order flow (9.5). Turn on reduced motion and check that the sheets don't animate (9.6).
- **Load speed:** Run Lighthouse with mobile Slow 4G and check that the menu is visible within 3 s (9.7).
- **Deployment:** Check the Vercel deploy over HTTPS (10.2, 10.3). Open `/qr` and `/checkout` directly on the live site and confirm neither returns a 404 (10.5).
- **Real phones:** Scan a printed QR on Android and iOS, place an order, and confirm the message arrives at 8800409053 with the correct table and total.
- **Code review:** Check that no restaurant data is hard-coded outside `src/config/restaurant.ts` (8.6). The README itself is reviewed (10.6).
