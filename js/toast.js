/* toast.js
   showToast(message, linkHref): a small message at the bottom of the page.
   The item pages call it after adding something to the cart (see quantifier.js). */

const TOAST_MS = 2500;        // how long the toast stays on screen

let toastEl = null;
let hideTimer = null;

function getToast() {
    if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.className = 'toast';
        toastEl.setAttribute('role', 'status');           // read out politely by screen readers
        document.body.append(toastEl);
    }
    return toastEl;
}

function showToast(message, linkHref) {
    const toast = getToast();

    // textContent (not innerHTML), so an item name can never inject markup
    const text = document.createElement('span');
    text.textContent = message;
    toast.replaceChildren(text);

    if (linkHref) {
        const link = document.createElement('a');
        link.href = linkHref;
        link.textContent = 'View cart';
        toast.append(link);
    }

    // showing it again while it is up: small bump, and the timer starts over
    toast.classList.remove('bump');
    void toast.offsetWidth;
    toast.classList.add('show', 'bump');

    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => toast.classList.remove('show'), TOAST_MS);
}