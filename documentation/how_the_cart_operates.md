# Selections become the cart line / queue
- Each item page reads every option group (button groups and dropdowns) and stores the name, the chosen options, the unit price, and quantity.
- Choices set to "none" are left out of the details, you won't see "**Sweetener**: None".
  - Note: change `HIDDEN_VALUES` in **quantifier.js** if I wanna show
- The same item with the same options merges into 1 line with a higher quantity. A different option makes a new separate line, limit of 1 line is 20.

***

# Prices
- The button's `data-price` is the base price of one piece.
- A choice adds to it when its label contains `(+₱15)` like the upsize button.
  - Note: I can write `data-extra="15"` on any button or `<option>` instead.
- The `ADD TO CART [₱…]` label updates live as options and quantity change, including options that the lock script changes automatically. The cart stores the price of one piece, extras included.

***

# Cart Page
- `+` and `-` quantifiers work, `-` is disabled at 1, so use the remove button to take a line out.
- The remove button slides the item out to the left. About a quarter of a second in, the gap closes so the items below slide up, and the summary updates straight away. Timings are constants at the top of `cart.js`.
- Removing the last item shows the empty state with a "Browse the menu" button, and the checkout button is disabled.

***

# Order Summary
- One line per item, with "(2)" after the name when the quantity is above 1, then Subtotal, Discount and Total.
- Prices show centavos only when needed, such as ₱123.67.

***

# Promo Codes
- The table is `PROMOS` in `card-store.js`.
- `GUINOBATAN` = 5% off
- `BIKOL` = 10 pesos off
- Codes aren't case-sensitive, and Enter works in the box.
- Once a code is applied, the button turns into **Remove**.
- Wrong or empty codes show a red message.
- The active code is saved with the cart. To add a code, copy a line in `PROMOS`.

***

# More Notes
- Cart data lives in the browser on that one device, and is cleared if the visitor clears site data. Prices are calculated in the browser, so a visitor could edit them in DevTools.
- The cart is saved under `pcrCart` (and the code under `pcrPromo`), the same keys the old order.js used. Each line also keeps a customization text in the old shape, so a future checkout can use either format.
- If a visitor changes the cart in one tab, an open cart page in another tab updates itself.
- Everything uses relative paths, so it works on GitHub Pages in a repo subfolder.