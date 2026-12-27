/* order-list.js  (order-list.html only)
   Draws every saved order, newest first, grouped by month. Each row links to order.html,
   and its Reorder button puts the same items back in the cart.
   The status tags follow the clock, so they are refreshed every few seconds. */

(() => {
    const STATUS_REFRESH_MS = 5000;

    const peso = PCRCart.peso;
    const root = document.getElementById('order-groups');
    const emptyBox = document.getElementById('orders-empty');

    const make = (tag, className, text) => {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    };

    // the same icon as in your original markup
    const ICON = `
        <path d="M16 2C17.6569 2 19 3.34315 19 5V19C19 20.6569 17.6569 22 16 22H8C6.34315 22 5 20.6569 5 19V5C5 3.34315 6.34315 2 8 2V4C7.44772 4 7 4.44772 7 5V19C7 19.5523 7.44772 20 8 20H16C16.5523 20 17 19.5523 17 19V5C17 4.44772 16.5523 4 16 4V2Z" fill="currentColor" />
        <path d="M8 2C8 1.44772 8.44772 1 9 1H15C15.5523 1 16 1.44772 16 2V4H8V2Z" fill="currentColor" />
        <rect x="11" y="5" width="5" height="2" fill="currentColor" />
        <rect x="8" y="5" width="2" height="2" rx="1" fill="currentColor" />
        <rect x="11" y="9" width="5" height="2" fill="currentColor" />
        <rect x="8" y="9" width="2" height="2" rx="1" fill="currentColor" />
        <rect x="11" y="13" width="5" height="2" fill="currentColor" />
        <rect x="8" y="13" width="2" height="2" rx="1" fill="currentColor" />
        <rect x="11" y="17" width="5" height="2" fill="currentColor" />
        <rect x="8" y="17" width="2" height="2" rx="1" fill="currentColor" />`;

    function icon(className) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', className);
        svg.setAttribute('width', '24');
        svg.setAttribute('height', '24');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', 'none');
        svg.innerHTML = ICON;                       // fixed markup written above, never user text
        return svg;
    }

    const tags = new Map();                         // order id -> its status tag element

    function buildRow(order) {
        const row = make('div', 'order');

        const label = make('div', 'flex-col order-label');
        const names = order.items
            .map(item => item.quantity > 1 ? `${item.name} \u00D7${item.quantity}` : item.name)
            .join(', ');
        const link = make('a', 'order-desc order-link', names);
        link.href = `./order.html?id=${order.id}`;
        link.title = names;
        const date = make('p', 'order-date',
            `${PCROrders.dateText(order.createdAt)} \u00B7 ${PCROrders.timeText(order.createdAt)} \u00B7 ${peso(order.totals.total)}`);
        label.append(link, date);

        const tag = make('p', 'order-status-tag', PCROrders.statusLabel(order));
        tags.set(order.id, { tag, order });

        const reorder = make('button', 'order-reorder', 'Reorder');
        reorder.type = 'button';
        reorder.addEventListener('click', () => {
            PCROrders.reorder(order);
            window.location.href = './cart.html';
        });

        row.append(icon('icon order-icon'), label, tag, reorder);
        return row;
    }

    function render() {
        const orders = PCROrders.all();
        emptyBox.hidden = orders.length > 0;

        // group by month, keeping newest first
        const groups = new Map();
        orders.forEach(order => {
            const month = PCROrders.monthText(order.createdAt);
            if (!groups.has(month)) groups.set(month, []);
            groups.get(month).push(order);
        });

        root.replaceChildren(...[...groups].flatMap(([month, list]) => {
            const heading = make('div', 'flex-row center-v reset-lh');
            heading.append(icon('icon'), make('p', 'order-month', month));

            const listEl = make('div', 'orderlist');
            listEl.append(...list.map(buildRow));

            return [heading, listEl];
        }));
    }

    function refreshStatuses() {
        tags.forEach(({ tag, order }) => {
            const text = PCROrders.statusLabel(order);
            if (tag.textContent !== text) tag.textContent = text;
        });
    }

    render();
    setInterval(refreshStatuses, STATUS_REFRESH_MS);
})();