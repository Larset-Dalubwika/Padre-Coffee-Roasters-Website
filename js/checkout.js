/* checkout.js  (checkout.html only)
   - Delivery/Pickup, payment and tip buttons
   - checks the form, and shows a message under any field that is wrong
   - the Order Summary (items, subtotal, discount, tip, total) and the promo code box
   - PLACE ORDER saves the order (orders-store.js), empties the cart and opens order.html */

(() => {
    const peso = PCRCart.peso;
    const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
    const $ = (id) => document.getElementById(id);

    const make = (tag, className, text) => {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    };

    // what the customer has picked so far
    const state = { fulfillment: 'Delivery', method: 'Card', tip: '0' };      // tip: '0', '10', '15' or 'custom'
    const destinationText = { Delivery: '', Pickup: '' };                       // each mode keeps its own text

    const fields = {
        name: $('field-name'),
        email: $('field-email'),
        phone: $('field-phone'),
        dest: $('field-dest'),
        card: $('field-card'),
        tip: $('field-tip')
    };
    const placeBtn = $('place-order-btn');


    /* ---------- prefill from the last order ---------- */

    const saved = PCROrders.contact();
    fields.name.value = saved.name || '';
    fields.email.value = saved.email || '';
    fields.phone.value = saved.phone || '';


    /* ---------- showing and clearing errors ---------- */

    function setError(key, message) {
        $('err-' + key).textContent = message;
        fields[key].classList.toggle('invalid', !!message);
    }

    Object.keys(fields).forEach(key => {
        fields[key].addEventListener('input', () => setError(key, ''));       // typing clears its message
    });


    /* ---------- Delivery / Pickup ---------- */

    function renderFulfillment() {
        const delivery = state.fulfillment === 'Delivery';
        $('dest-label').textContent = delivery ? 'Delivery Address' : 'Pickup Location';
        fields.dest.placeholder = delivery ? 'Enter the delivery address' : 'Enter the pickup location';
        fields.dest.autocomplete = delivery ? 'street-address' : 'off';
        fields.dest.value = destinationText[state.fulfillment];
        setError('dest', '');
        renderPaymentHint();
    }

    document.querySelectorAll('.delivery-option-btn').forEach(button => {
        button.addEventListener('click', () => {
            destinationText[state.fulfillment] = fields.dest.value;         // keep what was typed
            state.fulfillment = button.dataset.fulfillment;
            document.querySelectorAll('.delivery-option-btn').forEach(b => b.classList.toggle('active', b === button));
            renderFulfillment();
        });
    });


    /* ---------- payment ---------- */

    function renderPaymentHint() {
        const hint = $('payment-hint');
        const cash = state.method !== 'Card';
        hint.hidden = !cash;
        hint.textContent = state.fulfillment === 'Delivery'
            ? 'Pay in cash when your order arrives.'
            : 'Pay in cash at the counter when you pick it up.';
    }

    document.querySelectorAll('.payment-option-btn').forEach(button => {
        button.addEventListener('click', () => {
            state.method = button.dataset.method;
            document.querySelectorAll('.payment-option-btn').forEach(b => b.classList.toggle('active', b === button));
            $('card-fields').hidden = state.method !== 'Card';
            setError('card', '');
            renderPaymentHint();
        });
    });

    // card number: digits only, shown in groups of four
    fields.card.addEventListener('input', () => {
        const digits = fields.card.value.replace(/\D/g, '').slice(0, 19);
        fields.card.value = digits.replace(/(.{4})/g, '$1 ').trim();
    });


    /* ---------- tip ---------- */

    document.querySelectorAll('.tip-option-btn').forEach(button => {
        button.addEventListener('click', () => {
            state.tip = button.dataset.tip;
            document.querySelectorAll('.tip-option-btn').forEach(b => b.classList.toggle('active', b === button));

            $('tip-custom-box').hidden = state.tip !== 'custom';
            if (state.tip === 'custom') fields.tip.focus();
            setError('tip', '');
            renderSummary();
        });
    });

    fields.tip.addEventListener('input', renderSummary);

    // the tip is worked out on what is left after the discount
    function tipFor(totals) {
        if (state.tip === 'custom') {
            const value = Number(fields.tip.value);
            return Number.isFinite(value) && value > 0 ? round2(Math.min(value, 100000)) : 0;
        }
        return round2((totals.subtotal - totals.discount) * Number(state.tip) / 100);
    }


    /* ---------- the order summary ---------- */

    function renderSummary() {
        const items = PCRCart.items();
        const totals = PCRCart.totals();
        const tip = tipFor(totals);

        $('receipt-items').replaceChildren(...items.map(item => {
            const line = make('div', 'receipt-item-line');
            const label = item.quantity > 1 ? `${item.name} (${item.quantity})` : item.name;
            line.append(
                make('div', 'item-linelabel', label),
                make('p', 'item-lineprice', peso(item.price * item.quantity))
            );
            return line;
        }));

        $('receipt-subtotal').textContent = peso(totals.subtotal);
        $('receipt-discount-label').textContent = totals.promo ? `Discount (${totals.promo.code})` : 'Discount';
        $('receipt-discount').textContent = '-' + peso(totals.discount);
        $('receipt-tip-label').textContent = /^\d+$/.test(state.tip) && Number(state.tip) > 0 ? `Tip (${state.tip}%)` : 'Tip';
        $('receipt-tip').textContent = peso(tip);
        $('receipt-total').textContent = peso(totals.total + tip);

        // empty cart: nothing to order
        $('checkout-empty').hidden = items.length > 0;
        placeBtn.disabled = items.length === 0;

        // promo box: shows the active code, and its button switches between Apply and Remove
        const promoInput = $('promo-input');
        if (totals.promo) promoInput.value = totals.promo.code;
        promoInput.readOnly = !!totals.promo;
        $('promo-btn').textContent = totals.promo ? 'Remove' : 'Apply';
    }

    function showPromoMessage(message, ok) {
        const el = $('promo-msg');
        el.textContent = message;
        el.className = ok ? 'promo-ok' : 'err';
    }

    function applyOrRemovePromo() {
        if (PCRCart.activePromo()) {
            PCRCart.clearPromo();
            $('promo-input').value = '';
            showPromoMessage('', true);
        } else {
            const result = PCRCart.applyPromo($('promo-input').value);
            showPromoMessage(result.message, result.ok);
        }
        renderSummary();
    }

    $('promo-btn').addEventListener('click', applyOrRemovePromo);
    $('promo-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') applyOrRemovePromo();
    });


    /* ---------- checking the form ---------- */

    function validate() {
        const problems = {};

        if (fields.name.value.trim().length < 2) problems.name = 'Please enter your name.';

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.value.trim())) {
            problems.email = 'Please enter a valid email address.';
        }

        const phone = fields.phone.value.replace(/[\s()-]/g, '');
        if (!/^(\+?63|0)9\d{9}$/.test(phone)) {
            problems.phone = 'Please enter a valid mobile number, like 0917 123 4567.';
        }

        if (fields.dest.value.trim().length < 5) {
            problems.dest = state.fulfillment === 'Delivery'
                ? 'Please enter your delivery address.'
                : 'Please enter the pickup location.';
        }

        if (state.method === 'Card' && !/^\d{13,19}$/.test(fields.card.value.replace(/\D/g, ''))) {
            problems.card = 'Please enter a valid card number.';
        }

        if (state.tip === 'custom' && fields.tip.value !== '' && !(Number(fields.tip.value) >= 0)) {
            problems.tip = 'The tip can\u2019t be negative.';
        }

        Object.keys(fields).forEach(key => setError(key, problems[key] || ''));
        return problems;
    }


    /* ---------- placing the order ---------- */

    let placing = false;

    function placeOrder() {
        if (placing) return;
        const orderError = $('err-order');
        orderError.textContent = '';

        if (!PCRCart.items().length) {
            orderError.textContent = 'Your cart is empty.';
            return;
        }

        const problems = validate();
        const firstBad = Object.keys(fields).find(key => problems[key]);
        if (firstBad) {
            orderError.textContent = 'Please fix the highlighted fields.';
            fields[firstBad].focus();
            fields[firstBad].scrollIntoView?.({ block: 'center', behavior: 'smooth' });
            return;
        }

        placing = true;
        placeBtn.disabled = true;

        const items = PCRCart.items();
        const totals = PCRCart.totals();
        const tip = tipFor(totals);
        const cardDigits = fields.card.value.replace(/\D/g, '');

        const customer = {
            name: fields.name.value.trim(),
            email: fields.email.value.trim(),
            phone: fields.phone.value.trim()
        };

        const order = PCROrders.create({
            customer,
            fulfillment: state.fulfillment,
            destination: fields.dest.value.trim(),
            // only the last 4 digits are kept, never the whole card number
            payment: state.method === 'Card'
                ? { method: 'Card', detail: '\u2022\u2022\u2022\u2022 ' + cardDigits.slice(-4) }
                : { method: 'Cash', detail: '' },
            tip: { label: state.tip === 'custom' ? 'Custom' : state.tip === '0' ? 'None' : state.tip + '%', amount: tip },
            items,
            totals: {
                subtotal: totals.subtotal,
                discount: totals.discount,
                promoCode: totals.promo ? totals.promo.code : null,
                tip,
                total: round2(totals.total + tip)
            }
        });

        PCROrders.saveContact(customer);
        PCRCart.clear();                                   // empties the cart and the promo code

        window.location.href = `./order.html?id=${order.id}&new=1`;
    }

    $('order-form').addEventListener('submit', (e) => {
        e.preventDefault();
        placeOrder();
    });


    /* ---------- start ---------- */

    renderFulfillment();
    renderSummary();

    const activePromo = PCRCart.activePromo();
    if (activePromo) showPromoMessage(`${activePromo.code} applied: ${activePromo.label}.`, true);
})();