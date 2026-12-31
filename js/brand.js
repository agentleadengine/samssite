(() => {
    const currentPath = path => path.replace(/index\.html$/, '').replace(/\.html$/, '').replace(/\/$/, '');
    const current = currentPath(location.pathname);
    for (const link of document.querySelectorAll('.topbar .nav-links a')) {
        const url = new URL(link.href);
        if (!url.hash && url.origin === location.origin && currentPath(url.pathname) === current) {
            link.setAttribute('aria-current', 'page');
        }
    }

    const numeric = /^[+−-]?[\d,.]+(?:%|×)?$/;
    for (const table of document.querySelectorAll('table')) {
        if (table.matches('[role=presentation]') || table.closest('svg')) continue;
        const existing = table.closest('.tablewrap, .cmp-matrix, .table-scroll');
        const wrapper = existing || document.createElement('div');
        wrapper.classList.add('table-scroll');
        wrapper.tabIndex = 0;
        wrapper.setAttribute('role', 'group');
        wrapper.setAttribute('aria-label', table.caption?.textContent.trim() || 'Table');
        if (!existing) {
            table.before(wrapper);
            wrapper.append(table);
        }
        const rows = [...table.rows];
        for (const [index] of [...(rows[0]?.cells || [])].entries()) {
            const cells = rows.filter(row => row.cells[index]?.tagName === 'TD').map(row => row.cells[index]);
            if (cells.length && cells.every(cell => numeric.test(cell.textContent.trim()))) {
                rows.forEach(row => row.cells[index]?.classList.add('numeric'));
            }
        }
    }
})();

// Tracking (Microsoft Clarity) + the booking calendar.
// /ma, /it and /teams are the links in website-form notes. They land here with ?from=..., which stays with the visit.
(() => {
    const names = { ma: 'ma-form', it: 'it-form', teams: 'teams-form' };
    let from = names[new URLSearchParams(location.search).get('from')] || '';
    try {
        if (from) sessionStorage.setItem('from', from);
        else from = sessionStorage.getItem('from') || '';
    } catch {}
    const seen = new Set();
    const event = name => {
        if (seen.has(name) || typeof window.clarity !== 'function') return;
        seen.add(name);
        window.clarity('event', name);
        if (from) window.clarity('event', `${from}_${name}`);
    };
    if (from && typeof window.clarity === 'function') window.clarity('set', 'from', from);
    event('visit');
    const page = location.pathname.replace(/\.html$/, '').replace(/\/$/, '');
    if (page === '/testimonials') event('saw_testimonials');

    document.addEventListener('click', e => {
        const a = e.target.closest?.('a[href]');
        if (!a) return;
        const href = a.getAttribute('href');
        if (href.startsWith('mailto:')) event('clicked_email');
        else if (href.startsWith('tel:')) event('clicked_phone');
        else if (/^(\/es)?\/contact$|^contact\.html$/.test(href)) event('clicked_contact');
        else if (/linkedin\.com/.test(href)) event('clicked_linkedin');
        else if (/testimonials/.test(href)) event('clicked_testimonials');
    }, true);
    document.addEventListener('play', e => { if (e.target.matches?.('video')) event('played_video'); }, true);
    setTimeout(() => event('stayed_30s'), 30000);
    addEventListener('scroll', () => {
        const deep = (scrollY + innerHeight) / document.documentElement.scrollHeight;
        if (deep > 0.5) event('read_half');
        if (deep > 0.9) event('read_all');
    }, { passive: true });

    const watch = (el, fn) => {
        if (!el) return;
        const io = new IntersectionObserver(list => {
            if (list.some(x => x.isIntersecting)) { io.disconnect(); fn(); }
        });
        io.observe(el);
    };
    watch(document.querySelector('#testimonials'), () => event('saw_testimonials'));

    const cal = document.querySelector('iframe[data-calendar]');
    if (!cal) return;
    cal.src = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ0kxNAYkyJ9wo8_EgDQ7ZSlqMy-hZs2SD-KyfbgwNHQcyMxSela1UA-lJvzJ0v0FcmwfGkxPeyB?gv=true';
    watch(cal, () => event('saw_calendar'));
    // Google does not tell the page about a booking, so count the first click inside the calendar.
    addEventListener('blur', () => setTimeout(() => {
        if (document.activeElement === cal) event('used_calendar');
    }));
})();
