/* cart-store.js
   The one place that reads and writes the cart. Used by the item pages, the cart page
   (and later checkout), so every page agrees on items, prices and totals.

   Everything is saved in the browser with localStorage, so it survives refreshes and is shared
   by all pages of the site. There is no server: the data stays on this device. */

const PCRCart = (() => {
    const CART_KEY = 'pcrCart';
    const PROMO_KEY = 'pcrPromo';
    const MAX_QTY = 20;                       // most of one line a customer can have

    // promo codes: "percent" takes a % off the subtotal, "amount" takes a fixed number of pesos off
    const PROMOS = {
        GUINOBATAN: { type: 'percent', value: 5, label: '5% off' },
        BIKOL: { type: 'amount', value: 10, label: '\u20B110 off' }
    };


    /* ---------- storage (falls back to memory if the browser blocks it) ---------- */

    const memory = {};
    const storage = {
        get(key) {
            try { return localStorage.getItem(key); } catch { return memory[key] ?? null; }
        },
        set(key, value) {
            try { localStorage.setItem(key, value); } catch { memory[key] = value; }
        },
        remove(key) {
            try { localStorage.removeItem(key); } catch { delete memory[key]; }
        }
    };


    /* ---------- helpers ---------- */

    const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
    const clampQty = (q) => Math.max(1, Math.min(MAX_QTY, Math.floor(Number(q)) || 1));

    // "₱167", or "₱41.75" when there are centavos
    function peso(n) {
        const r = round2(n);
        return '\u20B1' + (Number.isInteger(r) ? r : r.toFixed(2));
    }

    // two lines are the same line when they have the same name and the same chosen options
    const lineId = (name, options) =>
        name + '|' + options.map(o => `${o.label}=${o.value}`).join(';');

    function read() {
        try {
            const list = JSON.parse(storage.get(CART_KEY) || '[]');
            return Array.isArray(list) ? list : [];
        } catch {
            return [];
        }
    }

    function write(list) {
        storage.set(CART_KEY, JSON.stringify(list));
        window.dispatchEvent(new CustomEvent('pcr:cart'));      // for anything that wants to react (a header badge, say)
    }


    /* ---------- the cart ---------- */

    const items = () => read();
    const count = () => read().reduce((sum, line) => sum + line.quantity, 0);

    // item: { name, price (one piece, extras included), quantity, options: [{label, value}], image }
    function add({ name, price, quantity = 1, options = [], image = '' }) {
        const list = read();
        const id = lineId(name, options);
        const existing = list.find(line => line.id === id);

        if (existing) {
            existing.quantity = clampQty(existing.quantity + quantity);
            existing.price = round2(price);
        } else {
            list.push({
                id,
                name,
                price: round2(price),
                quantity: clampQty(quantity),
                options,
                customization: options.map(o => `${o.label}: ${o.value}`).join(', '),
                image
            });
        }
        write(list);
    }

    function setQuantity(id, quantity) {
        const list = read();
        const line = list.find(l => l.id === id);
        if (!line) return;
        line.quantity = clampQty(quantity);
        write(list);
    }

    function remove(id) {
        write(read().filter(line => line.id !== id));
    }

    function clear() {
        write([]);
        storage.remove(PROMO_KEY);
    }


    /* ---------- promo code ---------- */

    function activePromo() {
        const code = storage.get(PROMO_KEY);
        return code && PROMOS[code] ? { code, ...PROMOS[code] } : null;
    }

    function applyPromo(raw) {
        const code = String(raw || '').trim().toUpperCase();
        if (!code) return { ok: false, message: 'Enter a promo code first.' };
        if (!PROMOS[code]) return { ok: false, message: 'That promo code isn\u2019t valid.' };

        storage.set(PROMO_KEY, code);
        return { ok: true, code, message: `${code} applied: ${PROMOS[code].label}.` };
    }

    function clearPromo() {
        storage.remove(PROMO_KEY);
    }


    /* ---------- totals ---------- */

    function totals() {
        const subtotal = round2(read().reduce((sum, line) => sum + line.price * line.quantity, 0));
        const promo = activePromo();

        let discount = 0;
        if (promo) {
            discount = promo.type === 'percent'
                ? round2(subtotal * promo.value / 100)
                : Math.min(promo.value, subtotal);          // never more than the whole subtotal
        }

        return { subtotal, discount, total: round2(subtotal - discount), promo };
    }

    return {
        MAX_QTY, items, count, add, setQuantity, remove, clear,
        activePromo, applyPromo, clearPromo, totals, peso
    };
})();