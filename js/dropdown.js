if (CSS.supports('appearance', 'base-select')) {
    document.querySelectorAll('.dropdown').forEach(select => {
        let tracking = false;

        function track() {
            if (tracking) return;
            tracking = true;
            let idle = 0;

            (function check() {
                const open = select.matches(':open');
                const above = open &&
                    select.options[0].getBoundingClientRect().top < select.getBoundingClientRect().top;

                select.classList.toggle('open-up', above);

                if (open) idle = 0;
                if (open || idle++ < 10) requestAnimationFrame(check);
                else tracking = false;
            })();
        }

        // anything that can open or close the list
        ['click', 'keydown', 'change', 'blur'].forEach(evt =>
            select.addEventListener(evt, track));
    });
}