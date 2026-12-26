document.querySelectorAll('.info-icon').forEach(icon => {
    const info = icon.closest('.choices').querySelector('.info-text');
    if (!info) return;

    icon.addEventListener('click', () => {
        info.classList.toggle('open');
    });
});