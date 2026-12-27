/* order.js  (order.html only)
   Shows one saved order: the receipt, the details, and a status tracker that moves on with time.
   order.html?id=3          an order from the list
   order.html?id=3&new=1    the same, right after checkout ("Order Confirmed") */

(() => {
    const peso = PCRCart.peso;
    const $ = (id) => document.getElementById(id);

    const make = (tag, className, text) => {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    };

    const params = new URLSearchParams(window.location.search);
    const justPlaced = params.get('new') === '1';

    // no id in the address: show the most recent order
    const order = params.get('id') ? PCROrders.get(params.get('id')) : PCROrders.all()[0];

    if (!order) {
        // style.display, because these elements have a display value in the CSS that the hidden attribute can't beat
        $('order-view').style.display = 'none';
        $('order-status-panel').style.display = 'none';
        $('order-missing').hidden = false;
        return;
    }


    /* ---------- heading ---------- */

    if (justPlaced) {
        $('order-title').textContent = 'Order Confirmed';
        $('order-subtitle').textContent =
            `Order #${order.number} - confirmation sent to ${order.customer.email || 'your email'}.`;
        document.title = 'Order Confirmed';
    } else {
        $('order-title').textContent = `Order #${order.number}`;
        $('order-subtitle').textContent =
            `Placed on ${PCROrders.dateText(order.createdAt)} at ${PCROrders.timeText(order.createdAt)}.`;
        document.title = `Order #${order.number}`;
    }


    /* ---------- receipt ---------- */

    $('receipt-items').replaceChildren(...order.items.map(item => {
        const line = make('div', 'receipt-item-line');
        const label = item.quantity > 1 ? `${item.name} (${item.quantity})` : item.name;
        line.append(
            make('div', 'item-linelabel', label),
            make('p', 'item-lineprice', peso(item.price * item.quantity))
        );
        return line;
    }));

    const t = order.totals;
    $('receipt-subtotal').textContent = peso(t.subtotal);
    $('receipt-discount-label').textContent = t.promoCode ? `Discount (${t.promoCode})` : 'Discount';
    $('receipt-discount').textContent = '-' + peso(t.discount);
    $('receipt-tip').textContent = peso(t.tip || 0);
    $('receipt-tip-label').textContent = order.tip && /%$/.test(order.tip.label) ? `Tip (${order.tip.label})` : 'Tip';
    $('receipt-tip-line').style.display = t.tip ? '' : 'none';      // no tip, no line
    $('receipt-total').textContent = peso(t.total);

    $('reorder-btn').addEventListener('click', () => {
        PCROrders.reorder(order);
        window.location.href = './cart.html';
    });


    /* ---------- details ---------- */

    const rows = [
        ['Order type', order.fulfillment],
        [order.fulfillment === 'Delivery' ? 'Delivery address' : 'Pickup location', order.destination],
        ['Payment', order.payment.detail ? `${order.payment.method} ${order.payment.detail}` : order.payment.method],
        ['Name', order.customer.name],
        ['Phone', order.customer.phone],
        ['Placed', `${PCROrders.dateText(order.createdAt)}, ${PCROrders.timeText(order.createdAt)}`]
    ];

    $('order-info').replaceChildren(...rows.map(([label, value]) => {
        const row = make('div', 'order-info-row');
        row.append(make('span', 'order-info-label', label), make('strong', 'order-info-value', value));
        return row;
    }));


    /* ---------- status tracker (moves on with time) ---------- */

    const steps = [...document.querySelectorAll('#order-status-panel .status-container')];
    const labels = PCROrders.statusLabels(order);
    steps.forEach((step, i) => {
        step.querySelector('.stat-label').textContent = labels[i];
    });

    let timer = null;

    function renderStatus() {
        const current = PCROrders.statusIndex(order);
        const finished = current === steps.length - 1;

        steps.forEach((step, i) => {
            // everything before the current step is done; once it is all over, every step is done
            step.classList.toggle('done', i < current || finished);
            step.classList.toggle('active', i === current && !finished);
        });

        $('status-note').textContent = PCROrders.STATUS_NOTES[labels[current]] || '';

        if (finished) clearInterval(timer);                // nothing left to change
    }

    renderStatus();
    timer = setInterval(renderStatus, 1000);
})();