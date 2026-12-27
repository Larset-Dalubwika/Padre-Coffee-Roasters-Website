/* cart.js  (cart.html only)
   Draws the cart from cart-store.js and keeps the page in step with it:
   - quantity buttons change the line's quantity and price
   - REMOVE slides the item out to the left, then the items below slide up
   - the Order Summary on the right (items, subtotal, discount, total) follows every change
   - promo codes (the codes themselves live in cart-store.js) */

(() => {
    const SLIDE_MS = 400;              // item sliding out to the left
    const COLLAPSE_DELAY_MS = 250;     // the gap closes while the item is still leaving
    const COLLAPSE_MS = 300;           // items below sliding up
    const MIN_QTY = 1;                 // use REMOVE to take a line out
    const EASE = 'cubic-bezier(0.75, 0, 0.25, 1)';

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const list = document.getElementById('cart-list');
    const emptyBox = document.getElementById('cart-empty');
    const receiptItems = document.getElementById('receipt-items');
    const subtotalEl = document.getElementById('receipt-subtotal');
    const discountLabel = document.getElementById('receipt-discount-label');
    const discountEl = document.getElementById('receipt-discount');
    const totalEl = document.getElementById('receipt-total');
    const promoInput = document.getElementById('promo-input');
    const promoBtn = document.getElementById('promo-btn');
    const promoMsg = document.getElementById('promo-msg');
    const checkoutBtn = document.getElementById('checkout-btn');

    const peso = PCRCart.peso;

    const make = (tag, className, text) => {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    };


    /* ---------- one line of the cart ---------- */

    function buildRow(item) {
        const row = make('div', 'cart-item');
        row.dataset.id = item.id;

        const grid = make('div', 'col-4');

        // thumbnail
        const thumb = make('div', 'mini-thumbnail');
        const img = make('img', 'splash-img');
        img.src = item.image || './assets/iconography/logo.png';
        img.alt = item.name;
        thumb.append(img);

        // name and chosen options
        const info = make('div', 'flex-col');
        const details = make('p', 'cart-item-details');
        if (item.options && item.options.length) {
            item.options.forEach(o => {
                details.append(make('span', 'bold', `${o.label}: `), document.createTextNode(o.value + '\n'));
            });
        } else {
            details.textContent = 'Standard';
        }
        info.append(make('p', 'cart-item-name', item.name), details);

        // quantity and price
        const side = make('div', 'flex-col');
        const quantifier = make('div', 'quantifier col-adapt');
        const minus = make('button', 'quantity-btn', '-');
        const plus = make('button', 'quantity-btn', '+');
        minus.type = plus.type = 'button';
        minus.dataset.step = '-1';
        plus.dataset.step = '1';
        minus.setAttribute('aria-label', `Decrease ${item.name} quantity`);
        plus.setAttribute('aria-label', `Increase ${item.name} quantity`);
        quantifier.append(minus, make('p', 'quantity-value'), plus);
        side.append(quantifier, make('p', 'cart-price'));

        const remove = make('button', 'btn-remove', 'REMOVE');
        remove.type = 'button';
        remove.setAttribute('aria-label', `Remove ${item.name} from the cart`);

        grid.append(thumb, info, side, remove);
        row.append(grid);
        updateRow(row, item);
        return row;
    }

    // quantity, line price and the +/- buttons for one row
    function updateRow(row, item) {
        row.querySelector('.quantity-value').textContent = item.quantity;
        row.querySelector('.cart-price').textContent = peso(item.price * item.quantity);
        row.querySelector('[data-step="-1"]').disabled = item.quantity <= MIN_QTY;
        row.querySelector('[data-step="1"]').disabled = item.quantity >= PCRCart.MAX_QTY;
    }


    /* ---------- the order summary ---------- */

    function renderReceipt() {
        const items = PCRCart.items();
        const totals = PCRCart.totals();

        receiptItems.replaceChildren(...items.map(item => {
            const line = make('div', 'receipt-item-line');
            const label = item.quantity > 1 ? `${item.name} (${item.quantity})` : item.name;
            line.append(
                make('div', 'item-linelabel', label),
                make('p', 'item-lineprice', peso(item.price * item.quantity))
            );
            return line;
        }));

        subtotalEl.textContent = peso(totals.subtotal);
        discountLabel.textContent = totals.promo ? `Discount (${totals.promo.code})` : 'Discount';
        discountEl.textContent = '-' + peso(totals.discount);
        totalEl.textContent = peso(totals.total);

        checkoutBtn.disabled = items.length === 0;

        // the promo box shows the active code, and its button switches between Apply and Remove
        promoInput.value = totals.promo ? totals.promo.code : promoInput.value;
        promoInput.readOnly = !!totals.promo;
        promoBtn.textContent = totals.promo ? 'Remove' : 'Apply';
    }

    function showPromoMessage(message, ok) {
        promoMsg.textContent = message;
        promoMsg.className = ok ? 'promo-ok' : 'err';
    }

    function syncEmpty() {
        emptyBox.hidden = list.children.length > 0;
    }


    /* ---------- drawing everything ---------- */

    function renderAll() {
        list.replaceChildren(...PCRCart.items().map(buildRow));
        syncEmpty();
        renderReceipt();
    }


    /* ---------- quantity buttons and REMOVE ---------- */

    list.addEventListener('click', (e) => {
        const row = e.target.closest('.cart-item');
        if (!row || row.classList.contains('removing')) return;

        if (e.target.closest('.btn-remove')) {
            removeRow(row);
            return;
        }

        const button = e.target.closest('.quantity-btn');
        if (!button || button.disabled) return;

        const item = PCRCart.items().find(line => line.id === row.dataset.id);
        if (!item) return;

        PCRCart.setQuantity(item.id, item.quantity + Number(button.dataset.step));
        updateRow(row, PCRCart.items().find(line => line.id === item.id));
        renderReceipt();
    });

    function removeRow(row) {
        row.classList.add('removing');             // no more clicks on it
        PCRCart.remove(row.dataset.id);
        renderReceipt();                           // the summary updates straight away

        if (reduceMotion) {
            row.remove();
            syncEmpty();
            return;
        }

        // 1. slide out to the left
        row.animate(
            [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(-110%)', opacity: 0 }],
            { duration: SLIDE_MS, easing: EASE, fill: 'forwards' }
        );

        // 2. close the gap, so the items below slide up
        setTimeout(() => {
            const style = getComputedStyle(row);
            const from = {
                height: row.offsetHeight + 'px',
                marginBottom: style.marginBottom,
                paddingTop: style.paddingTop,
                paddingBottom: style.paddingBottom,
                borderTopWidth: style.borderTopWidth,
                borderBottomWidth: style.borderBottomWidth
            };
            const to = {
                height: '0px',
                marginBottom: '0px',
                paddingTop: '0px',
                paddingBottom: '0px',
                borderTopWidth: '0px',
                borderBottomWidth: '0px'
            };

            row.style.overflow = 'hidden';
            const collapse = row.animate([from, to], { duration: COLLAPSE_MS, easing: EASE, fill: 'forwards' });

            const done = () => {
                row.remove();
                syncEmpty();
            };
            collapse.finished.then(done, done);
        }, COLLAPSE_DELAY_MS);
    }


    /* ---------- promo code ---------- */

    function applyOrRemovePromo() {
        if (PCRCart.activePromo()) {
            PCRCart.clearPromo();
            promoInput.value = '';
            showPromoMessage('', true);
            renderReceipt();
            return;
        }

        const result = PCRCart.applyPromo(promoInput.value);
        showPromoMessage(result.message, result.ok);
        renderReceipt();
    }

    promoBtn.addEventListener('click', applyOrRemovePromo);
    promoInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') applyOrRemovePromo();
    });

    // can't check out an empty cart
    checkoutBtn.closest('form')?.addEventListener('submit', (e) => {
        if (!PCRCart.items().length) e.preventDefault();
    });

    // the cart was changed in another tab
    window.addEventListener('storage', (e) => {
        if (e.key === 'pcrCart' || e.key === 'pcrPromo') renderAll();
    });


    /* ---------- start ---------- */

    renderAll();

    const existing = PCRCart.activePromo();
    if (existing) showPromoMessage(`${existing.code} applied: ${existing.label}.`, true);
})();