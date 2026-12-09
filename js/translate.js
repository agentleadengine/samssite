(function () {
  'use strict';

  function addLanguageLink() {
    document.cookie = 'googtrans=; path=/; max-age=0';
    if (/(^|\.)samuelochoa\.com$/i.test(window.location.hostname)) {
      document.cookie = 'googtrans=; path=/; domain=samuelochoa.com; max-age=0';
    }

    var footer = document.querySelector('footer');
    if (!footer || footer.querySelector('a[hreflang]')) return;

    var spanish = document.documentElement.lang.toLowerCase().startsWith('es');
    var lines = footer.querySelectorAll('p');
    var line = lines[lines.length - 1] || footer;
    var link = document.createElement('a');
    link.href = spanish ? '/' : '/es/';
    link.lang = link.hreflang = spanish ? 'en' : 'es';
    link.textContent = spanish ? 'English' : 'Ver en español';
    line.append(' · ', link);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addLanguageLink, { once: true });
  } else {
    addLanguageLink();
  }
})();
