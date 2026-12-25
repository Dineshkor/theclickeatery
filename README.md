# Scan to Order – The Click Eatery

## What this is

A menu and ordering website for The Click Eatery.

1. Each table has a printed QR code.
2. A customer scans it with their phone. The menu opens with their table number filled in.
3. They pick dishes, choose options (for example Veg or Chicken), and add optional details.
4. They tap **Place order on WhatsApp**. WhatsApp opens with the order message already written, addressed to the restaurant's WhatsApp number.
5. The customer must press **Send** in WhatsApp. The order is not sent until they do.

There is no payment. The site is hosted on Vercel. One small server function and a free storage add-on remember which dishes the staff have switched off.

## Admin page: switch dishes off and on, change prices, and add new ones

When a dish runs out, staff open `https://<your-site>/admin` and switch it off. It disappears from the customer menu without any push or redeploy. A menu that is already open updates within about 20 seconds. If it was in a customer's cart, it is removed and the customer is told.

**Edit price** works on every dish, including separate Veg and Chicken prices. Add-on prices (Jhol, Egg, Paneer, Chicken) are still set in the code.

A price set on this page is kept in the storage and **overrides `src/config/restaurant.ts`**, so editing that dish's price in the file has no effect. To go back to the file's price, type it into **Edit price** and save.

The same page adds to the menu, again with no push:

- **Add dish:** name, price, category (an existing one or a new one), veg or non-veg, and an optional description and photo. An added dish has one price (no Veg/Chicken choice or extras).
- **Photos:** take one with the phone or pick one from the gallery. It is cropped to a square from the middle, so keep the dish in the centre. Use **Add photo** or **Change photo** under an added dish to set it later.
- **Add category:** customers see it once it has a dish.
- **Delete:** dishes and empty categories added on this page can be deleted. To rename one, delete it and add it again. Dishes from `src/config/restaurant.ts` can't be deleted or renamed here.

Added dishes are kept in the storage, not in `src/config/restaurant.ts`.

### One-time setup

1. In Vercel, open the project, go to **Storage**, add **Upstash Redis** on the free plan and connect it to the project. Keep the default variable names.
2. Push your code. If you pushed before connecting the storage, redeploy the project once.
3. Open `/admin` straight away and choose a 6-digit PIN. The first person to open the page sets it, so do not leave this for later.

Until the storage is connected, ordering works as before and every dish is shown.

### Good to know

- The PIN is stored scrambled in the storage, not in the code.
- After 10 wrong tries, that device waits 15 minutes. After 100 wrong tries in a day from all devices together, sign-in is locked for up to 24 hours.
- **Forgot the PIN:** in the storage's data browser, delete the key `clickeatery:admin-pin`, then open `/admin` and choose a new one.
- A daily automatic request (see `vercel.json`) keeps the free storage in use, because Upstash deletes free databases that get no requests for about 30 days.
- `npm run dev` uses a local file, `.data/menu.json`, instead of the online storage. Delete it to start again.

## Requirements

- **Node.js 22.12 or newer.** Building the site works on Node 20.19+, but the test runner (Vitest 5) needs 22.12+, so use 22.12+ for everything. Check with `node --version`.
- **npm**, which comes with Node.js.
- For deploying: a free GitHub account and a free Vercel account.

## Run locally

Run these in the project folder.

| Command | What it does |
|---|---|
| `npm install` | Installs the dependencies. Run once, and again after pulling changes. |
| `npm run dev` | Starts a local site. Open the address it prints, usually `http://localhost:5173`. Add `?table=5` to the address to act as a customer at table 5. |
| `npm run test` | Runs all tests once. |
| `npm run validate-config` | Checks the menu in `src/config/restaurant.ts` and lists every problem it finds. |
| `npm run build` | Type-checks the code, checks the menu, then builds the site into `dist/`. |
| `npm run preview` | Serves the built `dist/` folder locally, so you can check the real build. |

If the menu config has a mistake (a dish with no price, or two dishes with the same id), `npm run build` stops and prints a message naming the dish. On Vercel this means the deploy fails and the live site keeps the last working version.

## Deploy to Vercel

The free Hobby plan is enough.

1. Push this project to a GitHub repository.
2. In Vercel, click **Add New → Project** and import the repository.
3. Vercel detects the **Vite** framework preset. Keep the defaults:
   - Build command: `npm run build`
   - Output directory: `dist`
4. Click **Deploy**. Vercel gives the site an address like `https://your-project.vercel.app`, served over HTTPS.

`vercel.json` sends every path to `index.html`. This means pages like `/qr` and `/checkout` work when opened directly or refreshed, instead of showing a 404.

Every push to the `main` branch deploys again automatically.

## After the first deploy: set `siteUrl`

The QR codes contain the site address, so the address in the config must be correct before you print.

1. Open `src/config/restaurant.ts`.
2. Set `siteUrl` to the real address from Vercel, or to your custom domain if you add one:
   ```ts
   siteUrl: 'https://clickeatery.vercel.app',
   ```
3. Commit and push. Wait for Vercel to finish deploying.
4. Only now print the QR codes (next section).

If you change the address later, the printed codes will point to the old address and you will need to reprint them.

## Print table QR codes

1. Open `https://<your-site>/qr`. This page is not linked anywhere in the app, so customers will not find it.
2. Enter the number of tables (1 to 100).
3. Check that the address shown on the page matches your live site.
4. Click **Print QR codes**. Each A4 page holds 6 cards. Each card shows the restaurant name, the QR code and "Table N".
5. Before laminating, scan one printed code with a phone and check the menu opens with the right table number.

## Change the WhatsApp number

Orders go to the number in `whatsappNumber` in `src/config/restaurant.ts`.

```ts
whatsappNumber: '918800409053',
```

Write the country code followed by the number, digits only. No `+`, spaces or dashes. For the Indian mobile 8800409053 that is `918800409053`.

If the number is not valid (it must be 10 to 15 digits), the app disables ordering and shows customers: "Online ordering is unavailable right now. Please order with our staff."

The restaurant's general phone number is stored separately as `contactPhone` in the same file. Changing it does not affect where orders go.

## Edit the menu

The whole menu is in the `menu` list in `src/config/restaurant.ts`. Dishes appear on the site in the same order as in the file. The menu is split into categories. A category has either `items` directly, or `subcategories` that each have `items` (like All Day Snacks).

The menu currently has 62 items in these categories, in this order: Soups, Salad, All Day Snacks (Vegetarian, Chicken and Fish Snacks), Momo, Noodles & Fried Rice, Protein with Gravy, Desi Carbs, Desserts, and Beverages (Hot Beverages, Tea Selection and Cold Beverages). `npm run validate-config` prints the current item count.

### A simple item

```ts
{ id: 'creamy-tomato', name: 'Creamy Tomato', basePrice: 80 },
```

### An item with priced variants

Each variant has its own price, so there is no `basePrice`. The customer must pick one.

```ts
{
  id: 'tandoori-momo',
  name: 'Tandoori Momo',
  variants: [
    { id: 'veg', name: 'Veg', price: 130 },
    { id: 'chicken', name: 'Chicken', price: 170 },
  ],
  addOns: momoAddOns,
},
```

Variants without a price (like Steam / Potsticker on Chicken Momo, or Frappe / Iced Coffee) are a choice only. The item then needs a `basePrice`.

### An item with add-ons

Add-ons are optional extras. The customer can pick any number of them, and each adds its price.

```ts
{
  id: 'hakka-noodles',
  name: 'Hakka Noodles',
  basePrice: 100,
  addOns: noodleAddOns,
},
```

Shared add-on lists are defined at the top of the file and reused:

```ts
export const noodleAddOns: AddOn[] = [
  { id: 'egg', name: 'Egg', price: 20 },
  { id: 'paneer', name: 'Paneer', price: 30 },
  { id: 'chicken', name: 'Chicken', price: 40 },
];
```

### Common changes

- **Change a price:** edit the number, for example `basePrice: 80` to `basePrice: 90`.
- **Add an item:** copy an existing line in the right category, then change the `id`, `name` and price.
- **Remove an item:** delete its whole `{ ... },` line or block.
- **Add a category:** add a block to the `menu` list where you want it to appear:
  ```ts
  {
    id: 'breakfast',
    name: 'Breakfast',
    items: [
      { id: 'aloo-paratha', name: 'Aloo Paratha', basePrice: 60 },
    ],
  },
  ```

### Rules

- Every item `id` must be unique across the whole menu.
- Ids are lowercase words joined by dashes (kebab-case), for example `garlic-naan`.
- Prices are whole rupees, with no decimals and no `₹` sign.
- After editing, run `npm run validate-config`. It lists any problem with the id of the dish involved.

Customers' carts are saved on their phone for up to 3 hours. If you remove a dish or an option, it is dropped from any saved cart the next time that customer opens the site. Names and prices always come from the current menu.

## How an order looks in WhatsApp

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

WhatsApp shows the text between `*` in bold. The `Table`, `Name`, `Phone` and `Note` lines only appear when the customer has a table number or filled in that field. The order reference (`CE-1842-K7Q`) is also shown to the customer, so staff and customer can refer to the same order.

## Project structure

```
src/
  config/restaurant.ts   Restaurant details, WhatsApp number, menu and prices (the only file to edit)
  domain/                Business rules: prices, cart, search, table numbers, order message, WhatsApp link
  state/                 OrderContext: cart, table, checkout form, saving the cart on the phone
  components/            Header, category bar, search, menu rows, options sheet, cart, steppers
  pages/                 Menu, Checkout, Order sent, QR generator (/qr), Admin (/admin)
api/menu.ts              Server function: hidden dishes, added dishes and the staff PIN
server/                  Its logic, and the local stand-in used by npm run dev
scripts/
  validate-config.ts     Menu check that runs before every build
vercel.json              Sends page paths to index.html, and runs the daily storage request
```

## Pre-launch checklist

- [ ] In Chrome DevTools, check widths 320, 375, 768, 1024 and 1440 px. There is no horizontal scrolling, and buttons are at least 44 px tall.
- [ ] Using only the keyboard (Tab, Enter, Space, Escape), go through the whole order from menu to WhatsApp.
- [ ] Turn on reduced motion in the phone or computer settings. The sheets open without sliding.
- [ ] Run Lighthouse with mobile and Slow 4G. The menu is visible within 3 seconds.
- [ ] The Vercel site opens over HTTPS.
- [ ] Opening `/qr` and `/checkout` directly on the live site does not give a 404.
- [ ] On an Android phone and an iPhone, scan a printed QR code and place an order. Check it arrives at 8800409053 with the correct table number and total.
- [ ] Check that no restaurant details (name, numbers, dishes, prices) are written anywhere except `src/config/restaurant.ts`.

## Limitations

- The customer must tap **Send** in WhatsApp. If they don't, the restaurant receives nothing. The confirmation screen tells them this and has a **Resend on WhatsApp** button.
- Orders are not stored anywhere except the restaurant's WhatsApp chat. There is no order history or kitchen screen.
- There is no online payment. Customers pay at the restaurant.
- Sending orders automatically, without the customer tapping Send, would need the paid WhatsApp Business API. This project does not use it.
