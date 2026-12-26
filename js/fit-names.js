/* fit-names.js
   Adds the "min" class to any .menuitem-name whose text wraps onto a second line.
   A "min" you write by hand in the HTML is never touched. */

// true if the text of the element is spread over more than one line
function wraps(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const lineTops = new Set([...range.getClientRects()].map(r => Math.round(r.top)));
    return lineTops.size > 1;
}

function fitNames() {
    document.querySelectorAll('.menuitem-name').forEach(el => {
        // set by hand in the HTML: leave it alone
        if (el.classList.contains('min') && !el.hasAttribute('data-auto-min')) return;

        // start from the normal size, then measure
        el.classList.remove('min');
        el.removeAttribute('data-auto-min');

        if (wraps(el)) {
            el.classList.add('min');
            el.setAttribute('data-auto-min', '');
        }
    });
}

fitNames();
document.fonts.ready.then(fitNames);        // again once Montserrat has loaded: it changes the text width

// again when the window (and so the card width) changes
let resizeFrame;
window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(fitNames);
});