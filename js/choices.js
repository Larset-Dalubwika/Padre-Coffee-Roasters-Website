document.addEventListener('click', (e) => {
    const clicked = e.target.closest('.choice');
    if (!clicked) return;

    const group = clicked.closest('.choices');
    group.querySelectorAll('.choice').forEach(btn => {
        btn.classList.toggle('active', btn === clicked);
    });
});