# Pulse Stock

Start page = login (`index.html`). Tick "Remember me" to keep the username and password on that phone.

| Login | Username | Password | Pages |
|---|---|---|---|
| Owner | admin | Belltown2026! | Dashboard, Shops, Vaporizers, Tracking, Orders |
| Staff | staff | Pulse2026! | Shops (all stores, all categories), Vaporizers, Orders |

## Stock categories (Shops page)
Vapes (all brands from your workbook), Tobacco, Juul / Vuse pods, Super Speciosa, Nicotine pouches. Each has All stores, Home and one tab per shop.
Tobacco and Speciosa use one "In stock" count; the others use Front and Back.

## Order-list-only items (autocomplete, no stock counts)
Cigarettes, ZYN, ON, Papers, Cigars, Pipe tobacco, Hookah flavors, Scales, Pepper spray and Vaporizers. They appear when you type in the Orders page.
Left out of the import: the empty sheets, the duty schedule sheets and the old "Vape order list" sheet.

## Saving changes: Done and Undo
On Shops, changing a number only makes a draft (the card turns blue). Tap **Done** to save it; sales are calculated only then. **Undo** discards a draft, and **Undo last save** reverses the last saved change and removes its sales. Refill from back moves stock to front without counting a sale.

## Orders page
Pick the store from the dropdown (each store has its own list; Home is included). Type a product (autocomplete), set the quantity and tap Add. The list is grouped by category and brand. **Copy list** copies a text version; **Text / share** opens your share sheet or messages app. Stocked products show how many are left in back. Names and quantities can be edited. Tap Done when ordered; it moves to "Previous orders", grouped by date (filter with the date box). Every product card on Shops and Vaporizers has "Add to order list".

## How selling is calculated
A drop in a Front count = sold. A drop in a Back count = refilled to front. Raising a count = restock. Dashboard charts, Top 5, Tracking and Reports all use this.

## Owner extras
Reports (each product, plus a brand or category report in the banner on Shops): sales by days, weeks and months with one color per store.  Tracking: each tracked product is a card showing its name and the date and time tracking started. Tap a card to open its report (sales, line chart per store, stock now), then tap Download PDF and choose "Save as PDF" on the print sheet. Dashboard: one line graph of units sold for every category; tap it to open the top 10 (everything, or per category). Location cards show how many different flavors each store has in stock.

## GitHub Pages
Upload everything (keep `data/`), Settings > Pages > `main` / root, open the https link.

## Saving data (important)
Edits, sales history, tracking and orders are saved only in the browser of the phone that made them. Use **Backup JSON** on Shops, and replace `data/inventory.json` in the repo or use **Import JSON** (owner) on another phone. Live syncing between phones needs an online database (Firebase or Supabase).

## Passwords
Hashes of `username:password` are in `data/users.json` (`printf 'admin:NewPass' | sha256sum`). Remember me stores the password in plain text on that device, and this login is only a casual lock on GitHub Pages.
# Smoke_shops
