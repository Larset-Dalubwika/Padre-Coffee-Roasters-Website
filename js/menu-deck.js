/* menu-deck.js
   Shows one menu category at a time.
   - the sidebar links switch category
   - the title and description slide down inside a mask that resizes to fit any text length
   - the cards flip over, one after another, to reveal the new category's items

   Every <section id="..."> inside .not-sidebar is a category. Its .menu-catheader, .menu-catdesc
   and .menu-item cards are used as the data. Add a section and a sidebar link, and nothing else.
   Speeds are set in CSS (--splash-* and --flip-* on .menu-stage). */

const STAGGER_MS = 60;            // delay between one card flipping and the next

const page = document.querySelector('.not-sidebar');
const sidebarLinks = [...document.querySelectorAll('.sidebar-nav[href^="#"]')];
const sections = page ? [...page.children].filter(el => el.matches('section[id]')) : [];

if (page && sections.length) {

    /* ---------- helpers ---------- */

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stagger = reduceMotion ? 0 : STAGGER_MS;

    const clean = (text) => (text || '').replace(/\s+/g, ' ').trim();

    // "0.1s" or "100ms" -> milliseconds
    const toMs = (value) => {
        const v = String(value).trim();
        return (v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000) || 0;
    };

    const make = (tag, className) => {
        const el = document.createElement(tag);
        el.className = className;
        return el;
    };


    /* ---------- read the categories from the HTML ---------- */

    const categories = new Map();
    sections.forEach(section => {
        categories.set(section.id, {
            title: clean(section.querySelector('.menu-catheader')?.textContent),
            desc: clean(section.querySelector('.menu-catdesc')?.textContent),
            items: [...section.querySelectorAll('.menu-item')]
        });
    });

    // build the stage, and park the original sections (hidden) as the source of the data
    const parking = make('div', 'menu-sources');
    parking.hidden = true;
    sections.forEach(section => parking.append(section));

    const stage = make('div', 'menu-stage');
    const titleBox = make('h2', 'menu-catheader text-mask');
    const descBox = make('p', 'menu-catdesc text-mask');
    const deck = make('div', 'col-3 gap-m menu-deck');
    titleBox.setAttribute('aria-live', 'polite');
    stage.append(titleBox, descBox, deck);

    page.replaceChildren(stage, parking);


    /* ---------- sliding text (the same effect as the hero title) ---------- */

    function createMask(box) {
        let current = null;

        // keeps the mask the right height when the text re-wraps (window resize, fonts loading)
        const watcher = new ResizeObserver(() => {
            if (current) box.style.height = current.offsetHeight + 'px';
        });

        return function swap(text) {
            const incoming = make('span', 'mask-item');
            incoming.textContent = text;
            box.append(incoming);

            box.style.height = incoming.offsetHeight + 'px';       // CSS animates the height change

            const style = getComputedStyle(box);
            const timing = {
                duration: toMs(style.getPropertyValue('--splash-duration')),
                easing: style.getPropertyValue('--splash-ease').trim() || 'ease',
                fill: 'both'
            };

            incoming.animate(
                [{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }], timing);

            const outgoing = current;
            if (outgoing) {
                outgoing.setAttribute('aria-hidden', 'true');
                const leave = outgoing.animate(
                    [{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], timing);
                const cleanup = () => outgoing.remove();
                leave.finished.then(cleanup, cleanup);
            }

            current = incoming;
            watcher.disconnect();
            watcher.observe(incoming);
        };
    }

    const swapTitle = createMask(titleBox);
    const swapDesc = createMask(descBox);


    /* ---------- flipping cards ---------- */

    // as many slots as the biggest category needs
    const slotCount = Math.max(...[...categories.values()].map(c => c.items.length));
    const slots = [];

    for (let i = 0; i < slotCount; i++) {
        const el = make('div', 'flip-slot is-gone');
        const inner = make('div', 'flip-inner');
        const front = make('div', 'face front');
        const back = make('div', 'face back');
        back.inert = true;
        inner.append(front, back);
        el.append(inner);
        deck.append(el);
        slots.push({ el, inner, front, back, flipped: false, filled: false });
    }

    // the face that is turned away right now
    const hiddenFace = (slot) => slot.flipped ? slot.front : slot.back;
    const visibleFace = (slot) => slot.flipped ? slot.back : slot.front;

    function showCards(items, instant) {
        const changing = [];

        slots.forEach((slot, i) => {
            const item = items[i];
            if (!item && !slot.filled) return;                      // empty before and after

            const face = instant ? visibleFace(slot) : hiddenFace(slot);
            face.replaceChildren(...(item ? [item.cloneNode(true)] : []));

            slot.el.classList.remove('is-gone');
            changing.push({ slot, index: i, hasItem: !!item });
            slot.filled = !!item;
        });

        // the names may need the smaller "min" size (fit-names.js)
        if (typeof fitNames === 'function') fitNames();

        if (instant) {
            slots.forEach(slot => slot.el.classList.toggle('is-gone', !slot.filled));
            return 0;
        }

        void deck.offsetWidth;                                      // let newly shown slots settle first

        changing.forEach(({ slot, index }) => {
            slot.inner.style.transitionDelay = `${index * stagger}ms`;
            slot.flipped = !slot.flipped;
            slot.el.classList.toggle('flipped', slot.flipped);
            slot.front.inert = slot.flipped;                        // only the visible face can be clicked
            slot.back.inert = !slot.flipped;
        });

        // when everything has finished: empty the old faces, remove slots with no item
        const flipMs = toMs(getComputedStyle(stage).getPropertyValue('--flip-time'));
        const total = flipMs + (changing.length ? changing[changing.length - 1].index * stagger : 0) + 60;

        setTimeout(() => {
            changing.forEach(({ slot, hasItem }) => {
                hiddenFace(slot).replaceChildren();
                if (!hasItem) slot.el.classList.add('is-gone');
            });
        }, total);

        return total;
    }


    /* ---------- switching category ---------- */

    let currentId = null;
    let busy = false;
    let pending = null;

    function highlight(id) {
        sidebarLinks.forEach(link => {
            link.classList.toggle('active', link.getAttribute('href') === '#' + id);
        });
    }

    function show(id, instant = false) {
        const category = categories.get(id);
        currentId = id;

        swapTitle(category.title);
        swapDesc(category.desc);

        busy = !instant;
        const wait = showCards(category.items, instant);

        if (!instant) {
            page.scrollTo?.({ top: 0, behavior: 'smooth' });
            setTimeout(() => {
                busy = false;
                if (pending && pending !== currentId) show(pending);
                pending = null;
            }, wait);
        }
    }

    function request(id) {
        if (!categories.has(id)) return;
        highlight(id);
        history.replaceState(null, '', '#' + id);

        if (busy) { pending = id; return; }       // the latest click wins once the flip is over
        if (id !== currentId) show(id);
    }

    // the whole padded box is clickable, not just the link text
    document.querySelectorAll('.sidebar-nav-container').forEach(box => {
        const link = box.querySelector('.sidebar-nav[href^="#"]');
        if (!link) return;
        const id = link.getAttribute('href').slice(1);

        if (!categories.has(id)) {                // a sidebar button without a section yet
            link.classList.add('unavailable');
            link.setAttribute('aria-disabled', 'true');
            box.classList.add('unavailable');
        }

        box.addEventListener('click', (e) => {
            e.preventDefault();                   // stops the link's own jump to #id
            request(id);
        });
    });

    window.addEventListener('hashchange', () => request(location.hash.slice(1)));


    /* ---------- start ---------- */

    const first = categories.has(location.hash.slice(1)) ? location.hash.slice(1) : sections[0].id;
    highlight(first);
    show(first, true);                            // cards appear at once, the text slides in
}