/* track.js
   Looping category carousel for the homepage.
   - one item is always centred, arrows move it one step at a time
   - the first item follows the last one, so it never ends
   - moves on by itself every few seconds, unless the mouse is over the track
   - the thumbnails slide sideways inside their frames while the track moves (horizontal parallax)

   How the movement works: the script keeps ONE number, the position of the track, and eases it
   towards the step you asked for on every frame. The easing is several lerps chained together,
   which gives a soft start AND a soft stop (like an ease-in-out). Every item is placed from that
   number, so quick clicks just pull the track further, with no restarts and no jumps. */

const START_INDEX = 0;        // which item is centred first (0 = Coffee)
const AUTO_MS = 3000;         // time between automatic steps

const STAGES = 4;             // 1 = plain lerp (fast start); 3 = soft start and stop; 4-5 = closest to a smooth ease-in-out
const MAX_QUEUE = 3;          // how many steps ahead of the track the clicks may run

// how long a step takes is read from --track-time in your CSS (this is the fallback)
const DEFAULT_SETTLE_MS = 600;

// "98% of the way there after the settle time", for 1 to 5 chained lerps
const SETTLE_FACTOR = { 1: 3.91, 2: 5.83, 3: 7.52, 4: 9.08, 5: 10.58 };

const track = document.getElementById('menu-track');

if (track) {
    const container = track.closest('.menu-track-container');
    const items = [...track.querySelectorAll('.menu-track-item')];
    const prevBtn = container.querySelector('.track-prev');
    const nextBtn = container.querySelector('.track-next');
    const count = items.length;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let position = START_INDEX;   // where the track is drawn right now (a decimal while moving)
    let target = START_INDEX;     // where it is heading (always a whole number)

    // the chain of lerps: the first one chases the target, each next one chases the one before it,
    // and the last one is what gets drawn
    const stages = new Array(STAGES).fill(START_INDEX);

    const toMs = (value) => {
        const v = String(value).trim();
        return (v.endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000) || 0;
    };
    const settleSeconds = (toMs(getComputedStyle(track).getPropertyValue('--track-time')) || DEFAULT_SETTLE_MS) / 1000;
    const rate = SETTLE_FACTOR[STAGES] / settleSeconds;      // per second

    // the CSS slide is not used any more: this script moves the items on every frame
    items.forEach(el => el.classList.add('no-slide'));

    const mod = (n) => ((n % count) + count) % count;

    // distance from the centre, wrapped around the loop: ... -2, -1, 0, 1, 2 ...
    const wrap = (rel) => {
        const half = count / 2;
        return (((rel + half) % count) + count) % count - half;
    };


    /* ---------- horizontal parallax on the thumbnails ---------- */

    const PARALLAX_RANGE = 1.5;    // distance from the centre (in item widths) where the shift is at its maximum

    // moves every image inside its frame, depending on how far the frame is from the centre
    function updateParallax() {
        const box = container.getBoundingClientRect();
        const middle = box.left + box.width / 2;
        const extra = (parseFloat(getComputedStyle(items[0]).getPropertyValue('--parallax-extra')) || 0) / 100;

        items.forEach(el => {
            const frame = el.querySelector('.category-img-container');
            const img = el.querySelector('.category-img');
            if (!frame || !img) return;

            const r = frame.getBoundingClientRect();
            const distance = (r.left + r.width / 2 - middle) / r.width;      // 0 = centred, 1 = one item away
            const clamped = Math.max(-PARALLAX_RANGE, Math.min(PARALLAX_RANGE, distance));

            // the picture moves slower than its frame: against the direction the frame is travelling
            img.style.transform = `translateX(${(-clamped / PARALLAX_RANGE) * extra * r.width}px)`;
        });
    }

    window.addEventListener('resize', updateParallax);


    /* ---------- drawing ---------- */

    // puts every item where it belongs for the current position
    function render() {
        items.forEach((el, i) => {
            el.style.setProperty('--pos', wrap(i - position));
        });
        updateParallax();
    }

    // which item counts as "centred" follows the target, so styles and tab order update at once
    function markCenter() {
        const centre = mod(target);
        items.forEach((el, i) => {
            const pos = wrap(i - centre);
            el.classList.toggle('is-center', pos === 0);
            el.tabIndex = Math.abs(pos) <= 1 ? 0 : -1;      // off-screen links can't be tabbed to
        });
    }


    /* ---------- the lerp loop ---------- */

    let frameId = null;
    let lastTime = 0;

    function frame(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);    // seconds; capped so a paused tab doesn't leap
        lastTime = now;

        // frame-rate independent: the same speed on 60 Hz and 144 Hz screens
        const k = 1 - Math.exp(-rate * dt);
        let source = target;
        for (let i = 0; i < STAGES; i++) {
            stages[i] += (source - stages[i]) * k;
            source = stages[i];
        }
        position = stages[STAGES - 1];

        if (stages.every(value => Math.abs(target - value) < 0.001)) {
            stages.fill(target);
            position = target;
            frameId = null;
            render();
            return;
        }

        render();
        frameId = requestAnimationFrame(frame);
    }

    function step(direction) {
        // don't let the clicks run too far ahead of the track
        const next = target + direction;
        if (Math.abs(next - position) > MAX_QUEUE) return;

        target = next;
        markCenter();

        if (reduceMotion) {
            stages.fill(target);
            position = target;
            render();
            return;
        }

        if (frameId === null) {
            lastTime = performance.now();
            frameId = requestAnimationFrame(frame);
        }
    }

    prevBtn.addEventListener('click', () => step(-1));
    nextBtn.addEventListener('click', () => step(1));


    /* ---------- automatic movement ---------- */

    let timer = null;
    let hovering = false;
    let focused = false;

    function updateAutoplay() {
        clearInterval(timer);
        timer = null;
        if (reduceMotion || hovering || focused) return;
        timer = setInterval(() => {
            if (!document.hidden) step(1);
        }, AUTO_MS);
    }

    container.addEventListener('mouseenter', () => { hovering = true; updateAutoplay(); });
    container.addEventListener('mouseleave', () => { hovering = false; updateAutoplay(); });

    // keyboard users: pause while a button is focused (a mouse click doesn't count)
    container.addEventListener('focusin', (e) => {
        focused = e.target.matches(':focus-visible');
        updateAutoplay();
    });
    container.addEventListener('focusout', () => { focused = false; updateAutoplay(); });


    /* ---------- start ---------- */

    markCenter();
    render();
    void track.offsetWidth;
    track.classList.add('ready');
    updateAutoplay();
}