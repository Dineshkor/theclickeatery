# Requirements Document

## Introduction

Scan to Order lets customers at The Click Eatery (Shama Leeti Road, Shama Kapkote, Bageshwar 263633) scan a QR code at their table, browse the food menu on their phone, build a cart, review the total, optionally enter their name and phone number, and send the order to the restaurant's WhatsApp number.

The system is a static single-page web app built with React, Vite, TypeScript and Tailwind CSS. It has no backend. Orders are delivered by opening a `wa.me` link with a prefilled order message, which the customer sends from their own WhatsApp. The restaurant's WhatsApp number and menu data live in a configuration file so they can be changed without code changes elsewhere.

Out of scope: online payment, order history, a kitchen dashboard, automatic sending through the WhatsApp Business API, and stock or availability tracking.

## Glossary

- **Ordering_App**: The customer-facing static web app that shows the Menu, manages the Cart, and places orders.
- **QR_Generator**: A page within the same app that produces printable QR codes linking to the Ordering_App, one per table.
- **Restaurant_Config**: The configuration file holding the restaurant name, address, WhatsApp number, currency symbol, and Menu data.
- **Menu**: The ordered list of Categories and their Menu_Items, as printed on The Click Eatery food menu.
- **Category**: A Menu section such as Soups, Salad, All Day Snacks, Momo, Noodles & Fried Rice, Protein with Gravy, Desi Carbs, or Desserts. A Category may contain Subcategories (for example Vegetarian Snacks, Chicken Snacks, Fish Snacks).
- **Menu_Item**: A single orderable dish with a name and either a base price or a set of Variants.
- **Variant**: A mutually exclusive option of a Menu_Item that sets its price or type, for example Veg (₹130) or Chicken (₹170) for Tandoori Momo, or Chowmein or Fried Rice for Street Style Chowmein / Fried Rice.
- **Add_On**: An optional extra with its own price that can be attached to a Menu_Item, for example Add Jhol (+₹40) on momos, or Egg (+₹20), Paneer (+₹30), Chicken (+₹40) on noodles and fried rice.
- **Cart**: The customer's current collection of Cart_Lines.
- **Cart_Line**: One entry in the Cart, made of a Menu_Item, at most one selected Variant, zero or more selected Add_Ons, and a quantity.
- **Unit_Price**: The price of one unit of a Cart_Line: the Variant price (or base price when the Menu_Item has no price-setting Variants) plus the sum of the selected Add_On prices.
- **Line_Total**: Unit_Price multiplied by the Cart_Line quantity.
- **Order_Total**: The sum of all Line_Totals in the Cart.
- **Checkout_Screen**: The screen that shows the order summary, the Order_Total, and the Customer_Details form.
- **Customer_Details**: The optional customer name and optional customer phone number.
- **Table_Number**: The table identifier read from the `table` query parameter of the URL opened by the QR code.
- **Order_Message**: The plain-text WhatsApp message generated from the Cart, Table_Number, Customer_Details, and Order_Total.
- **Order_Reference**: A short identifier generated at order placement and included in the Order_Message so staff and customer can refer to the order.

## Requirements

### Requirement 1: Open the menu by scanning a QR code

**User Story:** As a customer, I want to scan a QR code at my table with my phone camera, so that I can open the menu without installing an app.

#### Acceptance Criteria

1. WHEN a customer opens the Ordering_App URL, THE Ordering_App SHALL display the Menu as the first screen.
2. WHEN the Ordering_App URL contains a `table` query parameter of 1 to 10 letters, digits, or hyphens, THE Ordering_App SHALL store that value as the Table_Number for the session.
3. IF the `table` query parameter is missing, empty, or contains characters other than letters, digits, and hyphens, THEN THE Ordering_App SHALL use the Table_Number restored with a saved Cart, or proceed without a Table_Number when none is restored.
4. WHILE a Table_Number is stored, THE Ordering_App SHALL display the Table_Number in the page header.
5. THE Ordering_App SHALL display the restaurant name, tagline, and address from the Restaurant_Config in the page header.

### Requirement 2: Generate table QR codes

**User Story:** As the restaurant owner, I want to print a QR code for each table, so that customers can scan and order from their table.

#### Acceptance Criteria

1. WHEN the restaurant owner enters a table count between 1 and 100 on the QR_Generator, THE QR_Generator SHALL display one QR code per table numbered from 1 to the entered count.
2. THE QR_Generator SHALL encode in each QR code the public site URL from the Restaurant_Config with the `table` query parameter set to that table's number.
3. THE QR_Generator SHALL display the restaurant name and the table number as readable text beneath each QR code.
4. WHEN the restaurant owner selects the print action, THE QR_Generator SHALL open the browser print dialog with a print layout that shows only the QR code cards.
5. IF the entered table count is not a whole number between 1 and 100, THEN THE QR_Generator SHALL display a validation message and SHALL NOT generate QR codes.
6. THE QR_Generator SHALL be reachable at a separate URL path that the Ordering_App does not link to from the customer-facing screens.

### Requirement 3: Browse the menu

**User Story:** As a customer, I want to browse dishes by category with clear prices, so that I can decide what to order.

#### Acceptance Criteria

1. THE Ordering_App SHALL display every Category, Subcategory, and Menu_Item defined in the Restaurant_Config, in the order they are defined.
2. THE Ordering_App SHALL display each Menu_Item with its name and price in Indian Rupees with the ₹ symbol.
3. WHERE a Menu_Item has price-setting Variants, THE Ordering_App SHALL display the price of each Variant next to the Variant name.
4. THE Ordering_App SHALL display a Category navigation bar that stays visible while the customer scrolls the Menu.
5. WHEN a customer selects a Category in the navigation bar, THE Ordering_App SHALL scroll the Menu to that Category.
6. WHILE the customer scrolls the Menu, THE Ordering_App SHALL highlight the Category currently in view in the navigation bar.
7. WHEN a customer types in the menu search field, THE Ordering_App SHALL display only the Menu_Items whose names contain the typed text, ignoring letter case.
8. IF no Menu_Item name contains the typed search text, THEN THE Ordering_App SHALL display a "no dishes found" message.

### Requirement 4: Choose variants and add-ons

**User Story:** As a customer, I want to pick options like Veg or Chicken and extras like Jhol or Egg, so that I get exactly the dish I want at the right price.

#### Acceptance Criteria

1. WHEN a customer adds a Menu_Item that has Variants or Add_Ons, THE Ordering_App SHALL open an options panel for that Menu_Item before adding it to the Cart.
2. WHILE the options panel is open for a Menu_Item with Variants, THE Ordering_App SHALL require exactly one Variant to be selected before enabling the add-to-cart action.
3. WHILE the options panel is open, THE Ordering_App SHALL allow the customer to select any number of the Menu_Item's Add_Ons, including none.
4. WHILE the options panel is open, THE Ordering_App SHALL display the Unit_Price for the current Variant and Add_On selection.
5. WHEN a customer adds a Menu_Item that has neither Variants nor Add_Ons, THE Ordering_App SHALL add one unit of that Menu_Item to the Cart without opening the options panel.
6. THE Ordering_App SHALL calculate the Unit_Price as the selected Variant price, or the base price when the Menu_Item has no price-setting Variants, plus the sum of the selected Add_On prices.

### Requirement 5: Manage the cart

**User Story:** As a customer, I want to change quantities and remove dishes, so that my order is correct before I send it.

#### Acceptance Criteria

1. WHEN a customer adds a Menu_Item with a Variant and Add_On selection identical to an existing Cart_Line, THE Ordering_App SHALL increase that Cart_Line quantity by one instead of creating a new Cart_Line.
2. WHEN a customer adds a Menu_Item with a Variant or Add_On selection that differs from every existing Cart_Line, THE Ordering_App SHALL create a new Cart_Line with quantity one.
3. WHEN a customer increases the quantity of a Cart_Line, THE Ordering_App SHALL add one to the quantity, up to a maximum of 20.
4. WHEN a customer decreases the quantity of a Cart_Line whose quantity is greater than one, THE Ordering_App SHALL subtract one from the quantity.
5. WHEN a customer decreases the quantity of a Cart_Line whose quantity is one, THE Ordering_App SHALL remove that Cart_Line from the Cart.
6. WHEN a customer selects remove on a Cart_Line, THE Ordering_App SHALL remove that Cart_Line from the Cart.
7. WHILE the Cart contains at least one Cart_Line, THE Ordering_App SHALL display a cart bar fixed to the bottom of the screen showing the total item count, the Order_Total, and a view-cart action.
8. WHILE the Cart is empty, THE Ordering_App SHALL hide the cart bar and disable the proceed action.
9. THE Ordering_App SHALL calculate each Line_Total as Unit_Price multiplied by quantity and the Order_Total as the sum of all Line_Totals.
10. WHEN the Cart changes, THE Ordering_App SHALL save the Cart and Table_Number to browser local storage.
11. WHEN the Ordering_App loads and browser local storage contains a saved Cart less than 3 hours old, THE Ordering_App SHALL restore that Cart and its saved Table_Number.
12. IF a saved Cart references a Menu_Item, Variant, or Add_On that no longer exists in the Restaurant_Config, THEN THE Ordering_App SHALL drop the affected Cart_Lines when restoring the Cart.
13. IF browser local storage contains a saved Cart that is 3 hours old or older, or that cannot be read, THEN THE Ordering_App SHALL discard it and start with an empty Cart.
14. WHEN a URL `table` query parameter is valid and differs from the restored Table_Number, THE Ordering_App SHALL use the Table_Number from the URL.

### Requirement 6: Review the order and enter customer details

**User Story:** As a customer, I want to see my order summary and total and optionally give my name and phone number, so that I can confirm the order and the restaurant can reach me.

#### Acceptance Criteria

1. WHEN a customer selects proceed from the Cart, THE Ordering_App SHALL display the Checkout_Screen.
2. THE Checkout_Screen SHALL list each Cart_Line with the Menu_Item name, selected Variant, selected Add_Ons, quantity, Unit_Price, and Line_Total.
3. THE Checkout_Screen SHALL display the total item count and the Order_Total.
4. WHILE a Table_Number is stored, THE Checkout_Screen SHALL display the Table_Number.
5. THE Checkout_Screen SHALL provide an optional name field that accepts up to 50 characters.
6. THE Checkout_Screen SHALL provide an optional phone number field.
7. IF the customer enters a phone number that is not a 10-digit Indian mobile number starting with 6, 7, 8, or 9, optionally prefixed with +91 or 0, THEN THE Checkout_Screen SHALL display a validation message and disable the place-order action.
8. WHEN the name and phone number fields are both empty, THE Checkout_Screen SHALL keep the place-order action enabled.
9. THE Checkout_Screen SHALL provide an optional special instructions field that accepts up to 200 characters.
10. WHEN the customer selects the back action on the Checkout_Screen, THE Ordering_App SHALL return to the Cart with the Cart and entered Customer_Details unchanged.

### Requirement 7: Place the order on WhatsApp

**User Story:** As a customer, I want to send my order to the restaurant on WhatsApp in one tap, so that the staff receive it immediately.

#### Acceptance Criteria

1. WHEN the customer selects place order, THE Ordering_App SHALL generate an Order_Reference and an Order_Message.
2. THE Ordering_App SHALL include in the Order_Message the restaurant name, the Order_Reference, the order date and time, the Table_Number when stored, each Cart_Line with quantity, item name, Variant, Add_Ons, and Line_Total, the Order_Total, the customer name when entered, the customer phone number when entered, and the special instructions when entered.
3. WHEN the Order_Message is generated, THE Ordering_App SHALL open the URL `https://wa.me/<number>?text=<encoded Order_Message>`, where `<number>` is the WhatsApp number from the Restaurant_Config and the message is URL-encoded.
4. WHEN the WhatsApp link has been opened, THE Ordering_App SHALL display a confirmation screen that tells the customer to press Send in WhatsApp and shows the Order_Reference.
5. WHILE the confirmation screen is displayed, THE Ordering_App SHALL keep the Cart unchanged and offer a resend action that reopens the same WhatsApp link.
6. WHEN the customer selects start new order on the confirmation screen, THE Ordering_App SHALL clear the Cart, Customer_Details, and special instructions and return to the Menu.
7. IF the Restaurant_Config WhatsApp number is missing or is not in international format of 10 to 15 digits, THEN THE Ordering_App SHALL disable the place-order action and display a message asking the customer to order with staff.
8. THE Ordering_App SHALL generate the Order_Message from the Cart such that the item lines, quantities, and amounts in the message match the Checkout_Screen exactly.

### Requirement 8: Restaurant configuration

**User Story:** As the restaurant owner, I want the WhatsApp number and menu kept in one configuration file, so that I can update prices, dishes, or the number without changing app code.

#### Acceptance Criteria

1. THE Restaurant_Config SHALL define the restaurant name, tagline, address, contact phone, WhatsApp number, public site URL, and Menu.
2. THE Restaurant_Config SHALL contain every Category, Subcategory, Menu_Item, Variant, Add_On, and price shown on The Click Eatery food menu.
3. THE Restaurant_Config SHALL set the WhatsApp number to 918800409053, which is the Indian mobile number 8800409053 in international format.
4. THE Restaurant_Config SHALL set the contact phone to 8057093172 as printed on the food menu.
5. THE Restaurant_Config SHALL list the dessert printed as "Chocolate Moose" under the name "Chocolate Mousse".
6. THE Ordering_App SHALL read all restaurant details and Menu data from the Restaurant_Config and SHALL NOT hard-code them in components.
7. IF the Restaurant_Config contains a Menu_Item without a base price and without price-setting Variants, THEN THE Ordering_App build SHALL fail with an error naming that Menu_Item.
8. IF the Restaurant_Config contains two Menu_Items with the same identifier, THEN THE Ordering_App build SHALL fail with an error naming the duplicate identifier.
9. THE Restaurant_Config SHALL contain a Beverages Category, placed after Desserts, with the Subcategories Hot Beverages, Tea Selection, and Cold Beverages and every item and price shown on The Click Eatery beverage menu.

### Requirement 9: Mobile usability and accessibility

**User Story:** As a customer using my phone at the table, I want the menu to be easy to read and tap, so that ordering is quick.

#### Acceptance Criteria

1. THE Ordering_App SHALL render without horizontal scrolling at viewport widths from 320 to 1440 pixels.
2. THE Ordering_App SHALL size every tappable control to at least 44 by 44 CSS pixels.
3. THE Ordering_App SHALL meet a text contrast ratio of at least 4.5:1 against its background for body text.
4. THE Ordering_App SHALL give every form field a visible label and every icon-only button an accessible name.
5. THE Ordering_App SHALL make every action reachable and operable by keyboard with a visible focus indicator.
6. WHERE the customer's device has reduced motion enabled, THE Ordering_App SHALL disable non-essential animations.
7. WHEN the Ordering_App loads on a 4G mobile connection, THE Ordering_App SHALL display the Menu within 3 seconds.

### Requirement 10: Hosting and deployment

**User Story:** As the restaurant owner, I want the app hosted for free on Vercel, so that customers can open it from the QR code without me running a server.

#### Acceptance Criteria

1. THE Ordering_App build SHALL produce only static files (HTML, CSS, JavaScript, images) that require no server-side code to run.
2. THE Ordering_App SHALL be deployable to the Vercel free (Hobby) plan as a Vite static site.
3. THE Ordering_App SHALL be served over HTTPS at the public site URL defined in the Restaurant_Config.
4. THE project SHALL include a `vercel.json` file that rewrites every path to `index.html`.
5. WHEN a customer opens the QR_Generator path or any Ordering_App path directly, THE Vercel deployment SHALL serve the Ordering_App instead of a "not found" page.
6. THE project SHALL include a README that documents how to build the Ordering_App, deploy it to Vercel, change the WhatsApp number, and edit Menu prices.
