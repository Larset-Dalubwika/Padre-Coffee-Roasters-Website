/* option-locks.js
   Lets one option force another option to a fixed value.

   SOURCE (any .choice button or <option>):
       data-lock="target-id=Value"                  one target
       data-lock="id-one=Value, id-two=Value"       several targets
       data-lock-reason="Why it is locked."         red text shown to the customer

   TARGET (a .choices block with an id): see the HTML template.
       Works on a dropdown or on a group of .choice buttons.
       For buttons, "Value" is the button's text, or its data-value if it has one. */


/* ---------- settings ---------- */

const CLARIFY_MS = 5000;           // how long the red text stays open after tapping a blocked option
const FLASH_MS = 1000;             // how long the red text/border lasts
const CLARIFY_EVENT = 'click';     // event name inside clarification-button.lottie's state machine


/* ---------- find every target (any .choices block that has a .clarify-icon) ---------- */

const targets = new Map();         // id -> state

document.querySelectorAll('.clarify-icon').forEach(icon => {
    const box = icon.closest('.choices');
    if (!box || !box.id) {
        console.warn('option-locks: a .clarify-icon needs a parent .choices with an id');
        return;
    }

    const select = box.querySelector('select');
    const buttons = [...box.querySelectorAll('.choice')];

    const t = {
        box,
        icon,
        select,
        buttons,
        control: select || buttons[0]?.parentElement,   // the thing that gets switched off
        panel: box.querySelector('.info-text'),
        message: box.querySelector('.info-text .subtext'),
        locked: false,
        open: false,
        saved: -1,                                      // what was picked before it got locked
        closeTimer: null,
        flashTimer: null
    };
    targets.set(box.id, t);

    // clicking the icon yourself works like the info button: plain toggle, no timer
    icon.addEventListener('click', () => {
        clearTimeout(t.closeTimer);
        t.open = !t.open;                               // the icon animates on its own
        t.panel.classList.toggle('open', t.open);
    });

    // tapping the blocked option: shake, flash red, open the text for a few seconds.
    // the control is inert, so the tap lands on the .choices box behind it.
    box.addEventListener('click', (e) => {
        if (!t.locked || e.target !== box) return;

        box.classList.remove('deny');
        void box.offsetWidth;                           // restart the animation
        box.classList.add('deny');
        clearTimeout(t.flashTimer);
        t.flashTimer = setTimeout(() => box.classList.remove('deny'), FLASH_MS);

        setClarify(t, true);
        clearTimeout(t.closeTimer);
        t.closeTimer = setTimeout(() => setClarify(t, false), CLARIFY_MS);
    });
});


/* ---------- helpers ---------- */

// opens/closes the red text and plays the icon animation
function setClarify(t, open) {
    if (open === t.open) return;
    t.open = open;
    t.panel.classList.toggle('open', open);
    t.icon.dotLottie?.stateMachineFireEvent(CLARIFY_EVENT);
}

function currentIndex(t) {
    return t.select
        ? t.select.selectedIndex
        : t.buttons.findIndex(b => b.classList.contains('active'));
}

function setIndex(t, i) {
    if (t.select) t.select.selectedIndex = i;
    else t.buttons.forEach((b, n) => b.classList.toggle('active', n === i));
}

function indexOfValue(t, value) {
    return t.select
        ? [...t.select.options].findIndex(o => o.value === value || o.textContent.trim() === value)
        : t.buttons.findIndex(b => (b.dataset.value || b.textContent.trim()) === value);
}

function lock(t, { value, reason }) {
    const i = indexOfValue(t, value);
    if (i < 0) {
        console.warn(`option-locks: "${value}" was not found in #${t.box.id}`);
        return;
    }
    if (!t.locked) {
        t.saved = currentIndex(t);
        t.locked = true;
    }
    setIndex(t, i);
    t.control.inert = true;                             // no clicks, no keyboard
    t.box.classList.add('blocked');
    if (t.message) t.message.textContent = reason;
}

function unlock(t) {
    if (!t.locked) return;
    setIndex(t, t.saved);
    t.locked = false;
    t.control.inert = false;
    t.box.classList.remove('blocked', 'deny');
    clearTimeout(t.closeTimer);
    setClarify(t, false);
}


/* ---------- work out which targets should be locked right now ---------- */

function refresh() {
    const wanted = new Map();                           // target id -> { value, reason }

    document.querySelectorAll('.choice.active[data-lock], option:checked[data-lock]').forEach(src => {
        const reason = src.dataset.lockReason || '';
        src.dataset.lock.split(',').forEach(pair => {
            const [id, value] = pair.split('=').map(s => s.trim());
            if (id && value) wanted.set(id, { value, reason });
        });
    });

    targets.forEach((t, id) => {
        if (wanted.has(id)) lock(t, wanted.get(id));
        else unlock(t);
    });
}

// setTimeout so choices.js has already moved the "active" class when this runs
document.addEventListener('click', (e) => {
    if (e.target.closest('.choice')) setTimeout(refresh);
});
document.addEventListener('change', (e) => {
    if (e.target.matches('select')) refresh();
});

refresh();