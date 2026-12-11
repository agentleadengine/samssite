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
