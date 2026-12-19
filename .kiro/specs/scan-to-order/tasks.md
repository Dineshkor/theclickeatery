# Implementation Plan: Scan to Order

## Overview

Build The Click Eatery's scan-to-order web app with React 19, Vite, TypeScript and Tailwind CSS v4, deployed as a static site on Vercel. Work proceeds from pure domain modules (with property tests) to state, UI pages, the QR generator, and deployment files.

## Tasks

- [x] 1. Scaffold the project
  - Create a Vite React TypeScript project in the workspace root
  - Install runtime deps: `react-router`, `lucide-react`, `qrcode.react`, `@fontsource/josefin-sans`, `@fontsource/karla`
  - Install dev deps: `tailwindcss`, `@tailwindcss/vite`, `vitest`, `vite-node`, `jsdom`, `fast-check`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `vitest-axe`
  - Configure `vite.config.ts` with the React and Tailwind plugins and a Vitest `test` block (jsdom environment, setup file importing jest-dom matchers)
  - Add `package.json` scripts `dev`, `validate-config`, `build` (`tsc -b && npm run validate-config && vite build`), `test` (`vitest --run`), `preview`
  - Add `vercel.json` with the rewrite of `/(.*)` to `/index.html`
  - Create the `src/config`, `src/domain`, `src/state`, `src/components`, `src/pages` and `scripts` folders
  - _Requirements: 10.1, 10.2, 10.4_

- [x] 2. Define domain types and the restaurant configuration
  - [x] 2.1 Create `src/domain/types.ts`
    - Define `Variant`, `AddOn`, `MenuItem`, `Subcategory`, `Category`, `RestaurantConfig`, `CartLine`, `Selection`, `SummaryLine`, `CartSummary`
    - _Requirements: 8.1_
  - [x] 2.2 Create `src/config/restaurant.ts` with the full menu
    - Set name, tagline "Good food • Great views • Better vibes", address, `contactPhone: '8057093172'`, `whatsappNumber: '918800409053'`, `siteUrl` placeholder, currency symbol
    - Define shared `momoAddOns` (Add Jhol ₹40) and `noodleAddOns` (Egg ₹20, Paneer ₹30, Chicken ₹40)
    - Enter every category, subcategory, item, variant and price from the design's menu table, with unique kebab-case ids and "Chocolate Mousse" spelling
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_
  - [x] 2.3 Implement `validateMenu` and `buildMenuIndex` in `src/domain/menu.ts`, and `scripts/validate-config.ts`
    - Report missing price, mixed priced/unpriced variants, duplicate item ids, duplicate variant or add-on ids within an item, and negative or non-integer prices, each naming the id
    - The script prints all errors and exits with code 1 when any exist
    - _Requirements: 8.7, 8.8_
  - [ ]* 2.4 Create shared fast-check arbitraries and write the property test for menu validation
    - Create `src/domain/__tests__/arbitraries.ts` with generators for valid menus, items, valid selections, and cart action sequences
    - **Property 19: Menu validation detects missing prices and duplicate ids**
    - **Validates: Requirements 8.7, 8.8**
  - [ ]* 2.5 Write config snapshot tests
    - Assert every printed menu name and price is present, `whatsappNumber === '918800409053'`, `contactPhone === '8057093172'`, "Chocolate Mousse" present, and `validateMenu(menu)` returns `[]`
    - _Requirements: 8.2, 8.3, 8.4, 8.5_

- [x] 3. Implement selection, pricing and cart logic
  - [x] 3.1 Implement `needsOptions` and `isSelectionValid` in `src/domain/selection.ts`
    - _Requirements: 4.1, 4.2, 4.3, 4.5_
  - [ ]* 3.2 Write property test for selection validity
    - **Property 6: Selection validity**
    - **Validates: Requirements 4.2, 4.3**
  - [x] 3.3 Implement `unitPrice`, `formatINR` and `summarizeCart` in `src/domain/pricing.ts`
    - `formatINR` uses en-IN digit grouping and the ₹ symbol
    - `summarizeCart` resolves names from the menu index and computes line totals, item count and order total
    - _Requirements: 3.2, 4.6, 5.9_
  - [ ]* 3.4 Write property test for rupee formatting
    - **Property 4: Rupee formatting round trip**
    - **Validates: Requirements 3.2**
  - [ ]* 3.5 Write property test for unit price
    - **Property 7: Unit price formula**
    - **Validates: Requirements 4.6**
  - [ ]* 3.6 Write property test for totals
    - **Property 10: Totals invariant**
    - **Validates: Requirements 5.9**
  - [x] 3.7 Implement `lineKey` and `cartReducer` in `src/domain/cart.ts`
    - Canonical key sorts add-on ids; `add` merges identical keys; `increment` caps at 20; `decrement` at 1 removes; `remove`, `clear`, `hydrate`
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_
  - [ ]* 3.8 Write property test for selection merging
    - **Property 8: Identical selections merge**
    - **Validates: Requirements 5.1, 5.2**
  - [ ]* 3.9 Write property test for the cart reducer
    - **Property 9: Cart reducer matches the reference model**
    - **Validates: Requirements 5.3, 5.4, 5.5, 5.6**

- [x] 4. Implement table, storage, customer and search logic
  - [x] 4.1 Implement `parseTable` and `resolveTable` in `src/domain/table.ts`
    - _Requirements: 1.2, 1.3, 5.14_
  - [ ]* 4.2 Write property test for table resolution
    - **Property 1: Table resolution**
    - **Validates: Requirements 1.2, 1.3, 5.14**
  - [x] 4.3 Implement `serializeCart` and `restoreCart` in `src/domain/storage.ts`
    - Store version, `savedAt`, table and lines (ids and quantities only); never throw on bad input; enforce the 3-hour expiry; drop lines with unknown item, variant or add-on ids; rebuild keys with `lineKey`
    - _Requirements: 5.11, 5.12, 5.13_
  - [ ]* 4.4 Write property test for storage round trip
    - **Property 11: Cart storage round trip**
    - **Validates: Requirements 5.11**
  - [ ]* 4.5 Write property test for stale references
    - **Property 12: Stale references are dropped**
    - **Validates: Requirements 5.12**
  - [ ]* 4.6 Write property test for expired or corrupt storage
    - **Property 13: Expired or corrupt storage is discarded**
    - **Validates: Requirements 5.13**
  - [x] 4.7 Implement `clampText` and `validatePhone` in `src/domain/customer.ts`
    - `clampText` slices by code point; `validatePhone` strips spaces and hyphens and accepts empty or `^(\+91|0)?[6-9]\d{9}$`, returning the bare 10 digits
    - _Requirements: 6.5, 6.7, 6.8, 6.9_
  - [ ]* 4.8 Write property test for text length limits
    - **Property 14: Text fields are length-limited**
    - **Validates: Requirements 6.5, 6.9**
  - [ ]* 4.9 Write property test for phone validation
    - **Property 15: Phone validation**
    - **Validates: Requirements 6.7**
  - [x] 4.10 Implement `filterMenu` in `src/domain/menu.ts`
    - Case-insensitive substring match on trimmed query; preserve order; drop empty subcategories and categories; empty query returns the menu unchanged
    - _Requirements: 3.7, 3.8_
  - [ ]* 4.11 Write property test for search filtering
    - **Property 5: Search filter matches the reference model**
    - **Validates: Requirements 3.7**

- [x] 5. Implement order message, WhatsApp link and QR helpers
  - [x] 5.1 Implement `createOrderReference` and `buildOrderMessage` in `src/domain/order.ts`
    - Reference format `CE-HHMM-XXX` in Asia/Kolkata time with an injected random source
    - Message follows the design format; optional Table, Name, Phone and Note lines only when present; strip `*`, `_`, `~` and backticks from customer text
    - _Requirements: 7.1, 7.2, 7.8_
  - [ ]* 5.2 Write property test for the order message
    - **Property 16: Order message is complete and matches checkout**
    - **Validates: Requirements 7.1, 7.2, 7.8**
  - [x] 5.3 Implement `isValidWhatsAppNumber` and `buildWhatsAppUrl` in `src/domain/whatsapp.ts`
    - _Requirements: 7.3, 7.7_
  - [ ]* 5.4 Write property test for the WhatsApp URL
    - **Property 17: WhatsApp URL round trip**
    - **Validates: Requirements 7.3**
  - [ ]* 5.5 Write property test for WhatsApp number validation
    - **Property 18: WhatsApp number validation**
    - **Validates: Requirements 7.7**
  - [x] 5.6 Implement `validateTableCount` and `buildTableUrls` in `src/domain/qr.ts`
    - _Requirements: 2.1, 2.2, 2.5_
  - [ ]* 5.7 Write property test for QR table URLs
    - **Property 2: QR table URL round trip**
    - **Validates: Requirements 2.1, 2.2**
  - [ ]* 5.8 Write property test for table count validation
    - **Property 3: Table count validation**
    - **Validates: Requirements 2.5**

- [x] 6. Checkpoint: domain layer complete
  - Run `npm run test` and `npm run validate-config`; ensure all tests pass, ask the user if questions arise.

- [x] 7. Build app state and shell
  - [x] 7.1 Implement `OrderContext` in `src/state/OrderContext.tsx`
    - Initialise from `restoreCart` and `resolveTable`; remove the `table` query parameter with `history.replaceState`
    - Persist cart and table to `localStorage` on change inside try/catch; mirror `lastOrder` to `sessionStorage`
    - Hold customer form values (name, phone, notes) and `lastOrder`; expose dispatch helpers and a memoised `CartSummary`
    - _Requirements: 1.2, 1.3, 5.10, 5.11, 5.12, 5.13, 5.14, 6.10, 7.5, 7.6_
  - [x] 7.2 Set up theme, fonts, routes and the `BottomSheet` primitive
    - In `src/index.css`, import Tailwind and define `@theme` tokens (paper, card, ink, muted, forest, forest-hover, line, danger), font families, focus-visible outline, `prefers-reduced-motion` handling and print styles for QR cards
    - Import Josefin Sans and Karla from `@fontsource` in `main.tsx`
    - In `App.tsx`, define routes `/`, `/checkout`, `/order-sent`, `/qr` and a catch-all redirect to `/`
    - Build `BottomSheet.tsx` on `<dialog>` with `showModal()`, a labelled title, a close button and a `motion-safe` slide-in
    - _Requirements: 9.2, 9.3, 9.5, 9.6, 10.5_
  - [ ]* 7.3 Write integration test for cart persistence
    - Dispatch an add through the provider and assert the stubbed `localStorage` contains the serialised cart
    - _Requirements: 5.10_

- [x] 8. Build the menu page and cart
  - [x] 8.1 Implement `Header`, `CategoryNav` and `SearchBar`
    - Header shows name, tagline, address, inline mountain SVG and the table badge when a table number is stored
    - CategoryNav is a sticky, horizontally scrollable chip bar; chips call `scrollIntoView` (instant under reduced motion); an `IntersectionObserver` sets the active chip
    - SearchBar is a labelled input with a clear button; MenuPage shows a "No dishes found" message for empty results
    - _Requirements: 1.4, 1.5, 3.4, 3.5, 3.6, 3.7, 3.8_
  - [x] 8.2 Implement `MenuSection`, `MenuItemRow`, `QuantityStepper` and `MenuPage`
    - Render all categories, subcategories and items from config in order with ₹ prices and per-variant prices
    - Add button dispatches `add` directly for simple items or opens the options sheet otherwise; show a stepper once a simple item is in the cart
    - Stepper buttons are at least 44×44 px with accessible names; + disabled at 20 with a polite live-region message
    - _Requirements: 1.1, 3.1, 3.2, 3.3, 4.1, 4.5, 5.3, 9.1, 9.2, 9.4_
  - [x] 8.3 Implement `OptionsSheet`
    - Variant radio group (required), add-on checkboxes, live unit price from `unitPrice`, Add to cart enabled only when `isSelectionValid`
    - _Requirements: 4.1, 4.2, 4.3, 4.4_
  - [x] 8.4 Implement `CartBar`, `CartSheet` and `OrderSummary`
    - CartBar fixed to the bottom, hidden when the cart is empty, shows item count, total and View cart; MenuPage adds matching bottom padding
    - CartSheet shows `OrderSummary` with steppers and remove buttons, and a Proceed button disabled when empty; opens automatically when navigated to with `state.openCart`
    - `OrderSummary` renders item name, variant, add-ons, quantity, unit price and line total from `CartSummary`, with an editable and read-only mode
    - _Requirements: 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 6.1, 6.2_
  - [ ]* 8.5 Write component tests for the menu and cart
    - Menu is first screen with header details and table badge; every config item renders in order; Tandoori Momo shows both variant prices; chip click calls `scrollIntoView`; mocked observer sets active chip; no-results message; options sheet gating and live price; Creamy Tomato adds directly; cart bar visibility, count and total; stepper and remove behaviour
    - _Requirements: 1.1, 1.4, 1.5, 3.1, 3.3, 3.5, 3.6, 3.8, 4.1, 4.4, 4.5, 5.7, 5.8_

- [x] 9. Build checkout and order confirmation
  - [x] 9.1 Implement `CheckoutPage`
    - Redirect to `/` when the cart is empty; show read-only `OrderSummary`, item count, total and table badge
    - Optional Name (max 50), Phone (`inputMode="tel"`, error on blur and submit via `aria-describedby`), Special instructions (max 200), all with visible labels
    - Disable Place order when the phone is invalid or the config WhatsApp number is invalid, and show the "order with staff" notice in the latter case
    - Back navigates to `/` with `state.openCart` and keeps form values
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 7.7, 9.4_
  - [x] 9.2 Implement the place-order handler
    - Synchronously inside the click: create the reference, build the message from the shared `CartSummary`, build the wa.me URL, call `window.open(url, '_blank')` with fallback to `location.assign(url)`, store `lastOrder`, navigate to `/order-sent`
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.8_
  - [x] 9.3 Implement `OrderSentPage`
    - Redirect to `/` without `lastOrder`; show "Almost done! Tap Send in WhatsApp", the reference, the summary and the fallback restaurant number 8800409053
    - Resend reopens `lastOrder.whatsappUrl`; Start new order clears the cart, customer form and `lastOrder`, then navigates to `/`
    - _Requirements: 7.4, 7.5, 7.6_
  - [ ]* 9.4 Write component tests for checkout and confirmation
    - Proceed opens checkout; checkout shows lines, totals and table; invalid phone disables Place order; empty details keep it enabled; Back preserves form values; Place order calls a `window.open` spy with the expected wa.me URL and shows confirmation; Resend reuses the URL with the cart unchanged; Start new order clears state; invalid config number disables Place order
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.7, 6.8, 6.10, 7.3, 7.4, 7.5, 7.6, 7.7_

- [x] 10. Build the QR generator page
  - [x] 10.1 Implement `QrGeneratorPage` at `/qr`
    - Table count input validated by `validateTableCount` with an inline message; grid of cards with `QRCodeSVG` of each table URL, restaurant name and "Table N"; Print button calls `window.print()`; set `noindex` meta; no customer page links here
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_
  - [ ]* 10.2 Write component tests for the QR generator
    - Entering 3 renders 3 labelled cards; invalid count shows the message and no cards; Print calls a `window.print` spy; customer pages contain no link to `/qr`
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.6_

- [x] 11. Accessibility, documentation and deployment checks
  - [ ]* 11.1 Write `vitest-axe` accessibility tests
    - Run axe on the Menu page, open Options sheet, Checkout page and QR page and expect no violations
    - _Requirements: 9.3, 9.4_
  - [x] 11.2 Write `README.md`
    - Local setup, `npm run dev`, `npm run test`, `npm run build`; Vercel import and deploy steps; setting `siteUrl` after the first deploy; changing the WhatsApp number; editing menu items and prices; printing QR codes from `/qr`; the manual pre-launch checklist from the design
    - _Requirements: 10.2, 10.3, 10.6_
  - [ ]* 11.3 Write deployment smoke tests
    - Assert `vercel.json` contains the rewrite to `/index.html`; run the production build and assert `dist/` contains `index.html` and only static assets
    - _Requirements: 10.1, 10.4_

- [x] 12. Final checkpoint
  - Run `npm run test` and `npm run build`; ensure all tests pass, ask the user if questions arise.

- [x] 13. Add the beverage menu
  - Add a `beverages` category after Desserts with subcategories `hot-beverages`, `tea-selection`, `cold-beverages` and every item and price from the design's menu table
  - Model "Frappe / Iced Coffee" as base ₹80 with unpriced variants Frappe / Iced Coffee
  - Update tests and the README that count or list menu items so they include the new items; `npm run validate-config` reports 62 items
  - _Requirements: 8.2, 8.9_

- [x] 14. Premium visual refresh
  - [x] 14.1 Theme tokens, fonts and shared decorative pieces
    - Install `@fontsource-variable/fraunces`; add `pine`, `brass`, `brass-light`, `paper-deep` tokens, `--font-serif`, grain overlay, soft card shadow, staggered fade-up keyframes (motion-safe)
    - Create shared decorative SVG components (mountain and pine line art, ridge divider, ornament rule) and a category icon map keyed by category id
    - _Requirements: 9.3, 9.6, 9.7_
  - [x] 14.2 Restyle the menu page
    - Hero header, category bar, section headers, dotted-leader item rows, Add pill, stepper, search bar, options sheet, cart bar and cart sheet per the design's "Premium refresh" section
    - _Requirements: 1.4, 1.5, 3.2, 3.3, 3.4, 9.1, 9.2, 9.3, 9.5, 9.6_
  - [x] 14.3 Restyle checkout, confirmation and QR pages
    - Same visual language; ticket-stub order reference on the confirmation page; QR cards with brand styling that still print cleanly
    - _Requirements: 6.2, 7.4, 2.3, 9.1, 9.2, 9.3_
  - [x] 14.4 Visual checkpoint
    - Run `npm run test` and `npm run build`; check widths 320, 375 and 768 px for horizontal overflow; verify contrast of every new text and background pair is at least 4.5:1
    - _Requirements: 9.1, 9.3_

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster first version.
- Each task references specific requirements for traceability.
- Property tests use fast-check with at least 100 runs and a `// Feature: scan-to-order, Property N: ...` tag comment.
- After the first Vercel deploy, set `siteUrl` in `src/config/restaurant.ts`, redeploy, then print the QR codes.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.1", "4.1", "4.7", "5.3", "5.6"] },
    { "id": 3, "tasks": ["2.4", "2.5", "3.3", "4.2", "4.8", "4.9", "4.10", "5.4", "5.5", "5.7", "5.8"] },
    { "id": 4, "tasks": ["3.2", "3.4", "3.5", "3.6", "3.7", "4.11", "5.1"] },
    { "id": 5, "tasks": ["3.8", "3.9", "4.3", "5.2"] },
    { "id": 6, "tasks": ["4.4", "4.5", "4.6"] },
    { "id": 7, "tasks": ["6"] },
    { "id": 8, "tasks": ["7.1", "7.2"] },
    { "id": 9, "tasks": ["7.3", "8.1", "8.2", "8.3", "10.1"] },
    { "id": 10, "tasks": ["8.4", "10.2"] },
    { "id": 11, "tasks": ["8.5", "9.1"] },
    { "id": 12, "tasks": ["9.2"] },
    { "id": 13, "tasks": ["9.3"] },
    { "id": 14, "tasks": ["9.4", "11.1", "11.2", "11.3"] },
    { "id": 15, "tasks": ["12"] },
    { "id": 16, "tasks": ["13"] },
    { "id": 17, "tasks": ["14.1"] },
    { "id": 18, "tasks": ["14.2"] },
    { "id": 19, "tasks": ["14.3"] },
    { "id": 20, "tasks": ["14.4"] }
  ]
}
```
