/* parallax.js
   Moves the hero background image slower than the page while you scroll.
   The distance is set in CSS with --parallax on .hero. */

const hero = document.querySelector('.hero');
const heroImg = hero?.querySelector('.herobg .splash-img');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (hero && heroImg && !reduceMotion) {
    const shift = parseFloat(getComputedStyle(hero).getPropertyValue('--parallax')) || 60;
    let queued = false;

    const update = () => {
        queued = false;

        const rect = hero.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;   // off screen: do nothing

        // 0 when the hero starts entering at the bottom, 1 when it has left at the top
        const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
        const clamped = Math.min(1, Math.max(0, progress));

        // -shift ... +shift: the image drifts down while the page scrolls up
        heroImg.style.transform = `translateY(${(clamped - 0.5) * 2 * shift}px)`;
    };

    const requestUpdate = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(update);   // at most one update per frame
    };

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    update();
}