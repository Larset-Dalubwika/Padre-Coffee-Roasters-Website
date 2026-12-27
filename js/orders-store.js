/* orders-store.js
   Saves placed orders in the browser (localStorage), like cart-store.js does for the cart.
   Used by checkout.html (creates an order), order.html and order-list.html (show it).

   There is no kitchen or server, so the order status moves on by itself with time:
   change STATUS_AT_SECONDS to make it faster or slower. */

const PCROrders = (() => {
    const ORDERS_KEY = 'pcrOrders';
    const SEQ_KEY = 'pcrOrderSeq';            // the last order number handed out
    const CONTACT_KEY = 'pcrContact';         // name, email and phone, to prefill the next checkout

    // seconds after placing the order when each status begins: Received, Preparing, Ready, Completed
    const STATUS_AT_SECONDS = [0, 10, 20, 30];


    /* ---------- storage (falls back to memory if the browser blocks it) ---------- */

    const memory = {};
    const storage = {
        get(key) {
            try { return localStorage.getItem(key); } catch { return memory[key] ?? null; }
        },
        set(key, value) {
            try { localStorage.setItem(key, value); } catch { memory[key] = value; }
        }
    };

    function readJson(key, fallback) {
        try {
            const value = JSON.parse(storage.get(key));
            return value ?? fallback;
        } catch {
            return fallback;
        }
    }


    /* ---------- orders ---------- */

    const isOrder = (o) => o && typeof o === 'object' && Array.isArray(o.items) && o.createdAt;

    // newest first
    function all() {
        const list = readJson(ORDERS_KEY, []);
        return (Array.isArray(list) ? list : []).filter(isOrder).sort((a, b) => b.createdAt - a.createdAt);
    }

    function get(id) {
        return all().find(order => String(order.id) === String(id)) || null;
    }

    // data: { customer, fulfillment, destination, payment, tip, items, totals }
    function create(data) {
        const seq = (Number(storage.get(SEQ_KEY)) || 0) + 1;
        storage.set(SEQ_KEY, String(seq));

        const order = {
            id: seq,
            number: String(seq).padStart(4, '0'),
            createdAt: Date.now(),
            ...data
        };

        const list = readJson(ORDERS_KEY, []);
        list.push(order);
        storage.set(ORDERS_KEY, JSON.stringify(list));
        return order;
    }


    /* ---------- status (moves on with time) ---------- */

    function statusIndex(order, now = Date.now()) {
        const seconds = (now - order.createdAt) / 1000;
        let index = 0;
        STATUS_AT_SECONDS.forEach((start, i) => {
            if (seconds >= start) index = i;
        });
        return index;
    }

    function statusLabels(order) {
        return ['Received', 'Preparing', order.fulfillment === 'Delivery' ? 'On the way' : 'Ready', 'Completed'];
    }

    const statusLabel = (order, now) => statusLabels(order)[statusIndex(order, now)];

    const STATUS_NOTES = {
        Received: 'We\u2019ve got your order.',
        Preparing: 'Your order is being prepared.',
        Ready: 'Your order is ready for pickup.',
        'On the way': 'Your order is on its way.',
        Completed: 'All done. Enjoy!'
    };


    /* ---------- reorder: put an old order's items back in the cart ---------- */

    function reorder(order) {
        if (typeof PCRCart === 'undefined' || !order) return false;
        order.items.forEach(item => PCRCart.add({
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            options: item.options || [],
            image: item.image || ''
        }));
        return true;
    }


    /* ---------- contact details (to prefill checkout) ---------- */

    const contact = () => readJson(CONTACT_KEY, {});
    const saveContact = (details) => storage.set(CONTACT_KEY, JSON.stringify(details));


    /* ---------- dates ---------- */

    const dateText = (ts) =>
        new Date(ts).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' });
    const timeText = (ts) =>
        new Date(ts).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
    const monthText = (ts) =>
        new Date(ts).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });

    return {
        all, get, create,
        statusIndex, statusLabels, statusLabel, STATUS_NOTES,
        reorder, contact, saveContact,
        dateText, timeText, monthText
    };
})();