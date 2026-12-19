// Restaurant_Config for The Click Eatery.
// This is the only file the owner needs to edit to change restaurant details,
// the WhatsApp number, dishes or prices. All prices are whole rupees.

import type { AddOn, RestaurantConfig } from '../domain/types';

/** Shared add-ons for momos. */
export const momoAddOns: AddOn[] = [{ id: 'add-jhol', name: 'Add Jhol', price: 40 }];

/** Shared add-ons for noodles and fried rice. */
export const noodleAddOns: AddOn[] = [
  { id: 'egg', name: 'Egg', price: 20 },
  { id: 'paneer', name: 'Paneer', price: 30 },
  { id: 'chicken', name: 'Chicken', price: 40 },
];

export const restaurant: RestaurantConfig = {
  name: 'The Click Eatery',
  tagline: 'Good food • Great views • Better vibes',
  address: 'Shama Leeti Road, Shama Kapkote, Bageshwar 263633',
  contactPhone: '8057093172',
  // Country code + number, digits only (Indian mobile 8800409053).
  whatsappNumber: '918800409053',
  // Placeholder: replace with the real Vercel URL (or custom domain) after the first deploy.
  siteUrl: 'https://clickeatery.vercel.app',
  currencySymbol: '₹',
  menu: [
    {
      id: 'soups',
      name: 'Soups',
      items: [
        { id: 'creamy-tomato', name: 'Creamy Tomato', basePrice: 80 },
        { id: 'manchow', name: 'Manchow', basePrice: 70 },
      ],
    },
    {
      id: 'salad',
      name: 'Salad',
      items: [
        { id: 'assorted-vegetable-salad', name: 'Assorted Vegetable Salad', basePrice: 90 },
        { id: 'seasonal-fruit-salad', name: 'Seasonal Fruit Salad', basePrice: 200 },
        { id: 'chicken-salad', name: 'Chicken Salad', basePrice: 160 },
      ],
    },
    {
      id: 'all-day-snacks',
      name: 'All Day Snacks',
      subcategories: [
        {
          id: 'vegetarian-snacks',
          name: 'Vegetarian Snacks',
          items: [
            { id: 'masala-peanut-chaat', name: 'Masala Peanut Chaat', basePrice: 120 },
            { id: 'crunchy-corns', name: 'Crunchy Corns', basePrice: 140 },
            { id: 'spring-rolls', name: 'Spring Rolls', basePrice: 130 },
            { id: 'manchurian-balls', name: 'Manchurian Balls', basePrice: 180 },
            { id: 'french-fries', name: 'French Fries', basePrice: 120 },
            { id: 'paneer-skewers', name: 'Paneer Skewers', basePrice: 250 },
            { id: 'cheese-chilli', name: 'Cheese Chilli', basePrice: 250 },
          ],
        },
        {
          id: 'chicken-snacks',
          name: 'Chicken Snacks',
          items: [
            { id: 'crispy-fried-chicken', name: 'Crispy Fried Chicken', basePrice: 280 },
            { id: 'schezwan-chilli-chicken', name: 'Schezwan Chilli Chicken', basePrice: 260 },
            { id: 'murgh-tandoori', name: 'Murgh Tandoori', basePrice: 280 },
            { id: 'chicken-tikka', name: 'Chicken Tikka', basePrice: 320 },
            { id: 'afgani-chicken', name: 'Afgani Chicken', basePrice: 300 },
          ],
        },
        {
          id: 'fish-snacks',
          name: 'Fish Snacks',
          items: [
            { id: 'fish-and-chips', name: 'Fish & Chips', basePrice: 350 },
            { id: 'chilli-fish', name: 'Chilli Fish', basePrice: 350 },
            { id: 'tawa-fish', name: 'Tawa Fish', basePrice: 320 },
            { id: 'grilled-fish', name: 'Grilled Fish', basePrice: 350 },
            { id: 'fish-tikka', name: 'Fish Tikka', basePrice: 350 },
          ],
        },
      ],
    },
    {
      id: 'momo',
      name: 'Momo',
      note: 'Steam or Potsticker',
      items: [
        {
          id: 'chicken-momo',
          name: 'Chicken Momo',
          basePrice: 150,
          variants: [
            { id: 'steam', name: 'Steam' },
            { id: 'potsticker', name: 'Potsticker' },
          ],
          addOns: momoAddOns,
        },
        {
          id: 'vegetarian-momo',
          name: 'Vegetarian Momo',
          basePrice: 100,
          variants: [
            { id: 'steam', name: 'Steam' },
            { id: 'potsticker', name: 'Potsticker' },
          ],
          addOns: momoAddOns,
        },
        {
          id: 'tandoori-momo',
          name: 'Tandoori Momo',
          variants: [
            { id: 'veg', name: 'Veg', price: 130 },
            { id: 'chicken', name: 'Chicken', price: 170 },
          ],
          addOns: momoAddOns,
        },
        {
          id: 'afgani-momo',
          name: 'Afgani Momo',
          variants: [
            { id: 'veg', name: 'Veg', price: 140 },
            { id: 'chicken', name: 'Chicken', price: 180 },
          ],
          addOns: momoAddOns,
        },
      ],
    },
    {
      id: 'noodles-fried-rice',
      name: 'Noodles & Fried Rice',
      items: [
        {
          id: 'street-style-chowmein-fried-rice',
          name: 'Street Style Chowmein / Fried Rice',
          basePrice: 80,
          variants: [
            { id: 'chowmein', name: 'Chowmein' },
            { id: 'fried-rice', name: 'Fried Rice' },
          ],
          addOns: noodleAddOns,
        },
        {
          id: 'hakka-noodles',
          name: 'Hakka Noodles',
          basePrice: 100,
          addOns: noodleAddOns,
        },
        {
          id: 'burnt-chilli-garlic-noodles-fried-rice',
          name: 'Burnt Chilli Garlic Noodles / Fried Rice',
          basePrice: 130,
          variants: [
            { id: 'noodles', name: 'Noodles' },
            { id: 'fried-rice', name: 'Fried Rice' },
          ],
          addOns: noodleAddOns,
        },
      ],
    },
    {
      id: 'protein-with-gravy',
      name: 'Protein with Gravy',
      items: [
        { id: 'kadhai-paneer', name: 'Kadhai Paneer', basePrice: 250 },
        { id: 'shahi-paneer', name: 'Shahi Paneer', basePrice: 280 },
        { id: 'butter-chicken', name: 'Butter Chicken', basePrice: 380 },
        { id: 'kadhai-chicken', name: 'Kadhai Chicken', basePrice: 360 },
        { id: 'chicken-tikka-masala', name: 'Chicken Tikka Masala', basePrice: 450 },
        { id: 'fish-curry', name: 'Fish Curry', basePrice: 390 },
        { id: 'mutton-rogan-josh', name: 'Mutton Rogan Josh', basePrice: 450 },
      ],
    },
    {
      id: 'desi-carbs',
      name: 'Desi Carbs',
      items: [
        { id: 'tawa-roti', name: 'Tawa Roti', basePrice: 15 },
        { id: 'tandoori-roti', name: 'Tandoori Roti', basePrice: 20 },
        { id: 'lachha-paratha', name: 'Lachha Paratha', basePrice: 35 },
        { id: 'plain-naan', name: 'Plain Naan', basePrice: 35 },
        { id: 'garlic-naan', name: 'Garlic Naan', basePrice: 65 },
        { id: 'plain-rice-bowl', name: 'Plain Rice Bowl', basePrice: 70 },
        { id: 'basmati-rice-bowl', name: 'Basmati Rice Bowl', basePrice: 120 },
      ],
    },
    {
      id: 'desserts',
      name: 'Desserts',
      items: [
        { id: 'chocolate-brownie', name: 'Chocolate Brownie', basePrice: 80 },
        { id: 'pastry', name: 'Pastry', basePrice: 60 },
        // Printed on the menu as "Chocolate Moose".
        { id: 'chocolate-mousse', name: 'Chocolate Mousse', basePrice: 40 },
      ],
    },
    {
      id: 'beverages',
      name: 'Beverages',
      subcategories: [
        {
          id: 'hot-beverages',
          name: 'Hot Beverages',
          items: [
            { id: 'latte', name: 'Latte', basePrice: 60 },
            { id: 'cappuccino', name: 'Cappuccino', basePrice: 60 },
            { id: 'americano', name: 'Americano', basePrice: 30 },
            { id: 'espresso', name: 'Espresso', basePrice: 30 },
            { id: 'instant-coffee', name: 'Instant Coffee', basePrice: 50 },
            { id: 'hot-chocolate', name: 'Hot Chocolate', basePrice: 90 },
          ],
        },
        {
          id: 'tea-selection',
          name: 'Tea Selection',
          items: [
            { id: 'masala-chai', name: 'Masala Chai', basePrice: 50 },
            { id: 'black-tea', name: 'Black Tea', basePrice: 30 },
            { id: 'lemon-tea', name: 'Lemon Tea', basePrice: 50 },
            { id: 'mint-tea', name: 'Mint Tea', basePrice: 30 },
            { id: 'green-tea', name: 'Green Tea', basePrice: 30 },
          ],
        },
        {
          id: 'cold-beverages',
          name: 'Cold Beverages',
          items: [
            { id: 'fresh-lemonade', name: 'Fresh Lemonade', basePrice: 60 },
            { id: 'virgin-mojito', name: 'Virgin Mojito', basePrice: 80 },
            {
              id: 'frappe-iced-coffee',
              name: 'Frappe / Iced Coffee',
              basePrice: 80,
              variants: [
                { id: 'frappe', name: 'Frappe' },
                { id: 'iced-coffee', name: 'Iced Coffee' },
              ],
            },
            { id: 'banana-shake', name: 'Banana Shake', basePrice: 100 },
            { id: 'lassi', name: 'Lassi', basePrice: 70 },
          ],
        },
      ],
    },
  ],
};

export default restaurant;
