/* hero-splash.js
   Rotates the .hero-header text. A random message slides down into view,
   and every few seconds the next one pushes it out the bottom.
   Speed and easing are set in CSS (--splash-duration, --splash-ease on .hero-header). */

// edit this list freely: greetings, jokes, anything
const MESSAGES = [
    'Tara, kape tayo!',
    'But first, coffee.',
    'Kape muna, bago ang lahat.',
    'Espresso yourself.',
    'You latte my heart.',
    'Don\u2019t worry, bean there.',
    'Life happens. Coffee helps.',
    'Good coffee, good day.',
    'Brewed fresh, served warm.',
    'Kumusta? Kape tayo.',
    'Babangon Tayooo...',
    'PJ, PJ! Gising, gising!'
];

const HOLD_MS = 3000;     // how long each message stays before the next one comes in

const box = document.querySelector('.hero-header');

if (box && MESSAGES.length) {
    let current = null;
    let index = -1;

    // "0.1s" or "100ms" -> milliseconds
    const toMs = (value) => {
        const v = value.trim();
        return (v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000) || 0;
    };

    // random message, never the same one twice in a row
    const pickNext = () => {
        if (MESSAGES.length === 1) return 0;
        let n;
        do { n = Math.floor(Math.random() * MESSAGES.length); } while (n === index);
        return n;
    };

    // keeps the mask the right height if the text re-wraps (resize, font loading)
    const watcher = new ResizeObserver(() => {
        if (current) box.style.height = current.offsetHeight + 'px';
    });

    const show = () => {
        index = pickNext();

        const incoming = document.createElement('span');
        incoming.className = 'splash-item';
        incoming.textContent = MESSAGES[index];
        box.append(incoming);

        // the mask grows or shrinks to fit the new text (animated by CSS)
        box.style.height = incoming.offsetHeight + 'px';

        const style = getComputedStyle(box);
        const timing = {
            duration: toMs(style.getPropertyValue('--splash-duration')),
            easing: style.getPropertyValue('--splash-ease').trim() || 'ease',
            fill: 'both'
        };

        // new text slides down from above...
        incoming.animate(
            [{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }],
            timing
        );

        // ...while the old text slides down and out
        const outgoing = current;
        if (outgoing) {
            const leave = outgoing.animate(
                [{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }],
                timing
            );
            const cleanup = () => outgoing.remove();
            leave.finished.then(cleanup, cleanup);
        }

        current = incoming;
        watcher.disconnect();
        watcher.observe(incoming);
    };

    const tick = () => {
        if (!document.hidden) show();          // skip while the tab is in the background
        setTimeout(tick, HOLD_MS);
    };

    box.textContent = '';                      // remove the fallback text from the HTML
    show();
    setTimeout(tick, HOLD_MS);
}