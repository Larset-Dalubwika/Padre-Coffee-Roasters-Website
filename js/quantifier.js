/* quantifier.js  (item pages)
   - the + and - buttons for the quantity
   - keeps the price on the ADD TO CART button up to date with the chosen options
   - adds the item to the cart (cart-store.js) and shows the toast (toast.js)

   Prices: the button's data-price is the base price of ONE piece. A choice adds to it when its
   label contains "(+₱15)", or when it has data-extra="15". */

// wrapped in a function so its names can't clash with other scripts on the page
(() => {
    const MIN_QTY = 1;
    const MAX_QTY = 20;
    const HIDDEN_VALUES = ['None'];           // choices with these values are left out of the cart's details

    const panel = document.querySelector('.select-panel');
    const qtyValue = document.querySelector('.quantity-value');
    const addBtn = document.querySelector('.add-to-cart');

    if (panel && qtyValue && addBtn) {
        const basePrice = Number(addBtn.dataset.price) || 0;
        let quantity = 1;

        const money = (n) => '\u20B1' + (Number.isInteger(n) ? n : n.toFixed(2));

        /* ---------- reading the choices ---------- */

        const PRICE_IN_TEXT = /\+\s*\u20B1\s*([\d.,]+)/;

        // extra pesos for one choice (a button or an <option>)
        function extraOf(el) {
            if (el.dataset.extra) return Number(el.dataset.extra) || 0;
            const match = el.textContent.match(PRICE_IN_TEXT);
            return match ? Number(match[1].replace(/,/g, '')) || 0 : 0;
        }

        // "Upsize (+₱15)" -> "Upsize"
        const cleanText = (text) =>
            text.replace(/\s*\(\s*\+\s*\u20B1[\d.,]+\s*\)/, '').replace(/\s+/g, ' ').trim();

        function readSelection() {
            const options = [];
            let extras = 0;

            panel.querySelectorAll('.choices').forEach(group => {
                const label = group.querySelector('.choice-name')?.textContent.trim();
                const select = group.querySelector('select');
                const picked = select ? select.selectedOptions[0] : group.querySelector('.choice.active');
                if (!label || !picked) return;

                extras += extraOf(picked);

                const value = cleanText(picked.textContent);
                if (!HIDDEN_VALUES.includes(value)) options.push({ label, value });
            });

            return { options, extras };
        }


        /* ---------- the price on the button ---------- */

        function render() {
            const { extras } = readSelection();
            qtyValue.textContent = quantity;
            addBtn.textContent = `ADD TO CART [${money((basePrice + extras) * quantity)}]`;
        }

        // buttons switching their "active" class, locks changing things, dropdowns changing
        new MutationObserver(render).observe(panel, {
            attributes: true,
            subtree: true,
            attributeFilter: ['class']
        });
        panel.addEventListener('change', render);

        document.querySelectorAll('.quantity-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                quantity = Math.min(MAX_QTY, Math.max(MIN_QTY, quantity + Number(btn.dataset.step)));
                render();
            });
        });


        /* ---------- adding to the cart ---------- */

        function thumbnailPath() {
            const src = document.querySelector('.select-thumbnail img')?.getAttribute('src') || '';
            const i = src.indexOf('assets/');
            return i >= 0 ? './' + src.slice(i) : src;        // "./assets/..." works from the cart page
        }

        addBtn.addEventListener('click', (e) => {
            e.preventDefault();                               // the button sits in a <form> that would leave the page

            const name = document.querySelector('.selected-item-name')?.textContent.trim() || 'Item';
            const { options, extras } = readSelection();

            if (typeof PCRCart === 'undefined') {
                console.error('cart-store.js is not loaded on this page');
                return;
            }

            PCRCart.add({
                name,
                price: basePrice + extras,
                quantity,
                options,
                image: thumbnailPath()
            });

            if (typeof showToast === 'function') {
                // the cart link comes from the header, so it works from any folder depth
                const cartLink = document.querySelector('.header-nav a[href$="cart.html"]')?.href;
                showToast(`${quantity} \u00D7 ${name} added to cart`, cartLink);
            }
        });

        render();
    }
})();