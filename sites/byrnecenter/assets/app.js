/* John J. Byrne Community Center: shared chrome for the redesign kit.
   Injects the Design Review Bar, site header (with mobile menu) and footer.
   Pages provide: <body data-page="home">, <div id="review-bar"></div>,
   <div id="site-header"></div>, <div id="site-footer"></div>.
   Links carry data-tpl (template file) and href (live byrncenter.org fallback).
   When a template is built, add its file to BUILT and every link switches to it. */
(function () {
  "use strict";

  // Templates that exist in this kit. Add a file here once it is built.
  var BUILT = ["index.html", "template-program.html", "template-events.html", "template-event-detail.html", "template-about.html", "template-blog-list.html", "template-blog-post.html", "template-support.html", "template-directory.html", "template-contact.html", "templates.html"];

  var TEMPLATES = [
    { n: "01", file: "index.html", label: "Homepage", live: "https://byrncenter.org/" },
    { n: "02", file: "template-program.html", label: "Program", live: "https://byrncenter.org/youth-and-children/" },
    { n: "03", file: "template-events.html", label: "Events", live: "https://byrncenter.org/events-calendar/" },
    { n: "04", file: "template-event-detail.html", label: "Event + RSVP", live: "https://byrncenter.org/event/free-ai-workshop-jan-10-email-files-calendar/" },
    { n: "05", file: "template-about.html", label: "About", live: "https://byrncenter.org/about/" },
    { n: "06", file: "template-blog-list.html", label: "News list", live: "https://byrncenter.org/blog/" },
    { n: "07", file: "template-blog-post.html", label: "Article", live: "https://byrncenter.org/shake-a-rake-hofstra-students-gave-our-grounds-a-saturday/" },
    { n: "08", file: "template-support.html", label: "Support", live: "https://byrncenter.org/donate/" },
    { n: "09", file: "template-directory.html", label: "Directory", live: "https://byrncenter.org/business-directory/" },
    { n: "10", file: "template-contact.html", label: "Contact", live: "https://byrncenter.org/contact-us/" },
    { n: "Tour", file: "templates.html", label: "Site tour", live: null }
  ];

  var NAV = [
    { page: "about", label: "About", tpl: "template-about.html", live: "https://byrncenter.org/about/" },
    { page: "program", label: "Programs", tpl: "template-program.html", live: "https://byrncenter.org/programs/" },
    { page: "events", label: "Events", tpl: "template-events.html", live: "https://byrncenter.org/events-calendar/" },
    { page: "news", label: "News", tpl: "template-blog-list.html", live: "https://byrncenter.org/blog/" },
    { page: "support", label: "Support", tpl: "template-support.html", live: "https://byrncenter.org/gala/" },
    { page: "directory", label: "Directory", tpl: "template-directory.html", live: "https://byrncenter.org/business-directory/" },
    { page: "contact", label: "Contact", tpl: "template-contact.html", live: "https://byrncenter.org/contact-us/" }
  ];

  var built = function (f) { return BUILT.indexOf(f) !== -1; };
  var href = function (tpl, live) { return built(tpl) ? tpl : (live || "#"); };
  var current = (location.pathname.split("/").pop() || "index.html");
  var page = document.body.getAttribute("data-page") || "";

  var ICON = {
    fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V8.8c0-.5.3-.8.5-.8z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm4.9-8.9a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zM21.9 7c-.1-1.6-.4-3-1.6-4.2S17.6 1.2 16 1.1C14.4 1 9.6 1 8 1.1 6.4 1.2 5 1.5 3.8 2.7S2.2 5.4 2.1 7C2 8.6 2 15.4 2.1 17c.1 1.6.4 3 1.6 4.2s2.6 1.5 4.2 1.6c1.6.1 6.4.1 8 0 1.6-.1 3-.4 4.2-1.6s1.5-2.6 1.6-4.2c.1-1.6.1-8.4 0-10zm-2.1 12.3a3.3 3.3 0 0 1-1.9 1.9c-1.3.5-4.4.4-5.9.4s-4.6.1-5.9-.4a3.3 3.3 0 0 1-1.9-1.9c-.5-1.3-.4-4.4-.4-5.9s-.1-4.6.4-5.9A3.3 3.3 0 0 1 6.1 3.6C7.4 3.1 10.5 3.2 12 3.2s4.6-.1 5.9.4a3.3 3.3 0 0 1 1.9 1.9c.5 1.3.4 4.4.4 5.9s.1 4.6-.4 5.9z"/></svg>',
    yt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3-5.8 3z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.8 2.5h3.3l-7.2 8.2 8.5 11.2h-6.6l-5.2-6.8-6 6.8H1.3l7.7-8.8L.9 2.5h6.8l4.7 6.2 5.4-6.2zm-1.2 17.4h1.8L6.6 4.4H4.6l12 15.5z"/></svg>',
    li: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3V9.5zm7 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4V9.5z"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  var SOCIAL = [
    ["https://facebook.com/byrncenter", "Facebook", ICON.fb],
    ["https://instagram.com/byrncenter", "Instagram", ICON.ig],
    ["https://youtube.com/@byrncenter516", "YouTube", ICON.yt],
    ["https://x.com/byrncenter", "X", ICON.x],
    ["https://linkedin.com/company/byrncenter", "LinkedIn", ICON.li]
  ];
  var socialHTML = SOCIAL.map(function (s) {
    return '<a href="' + s[0] + '" aria-label="' + s[1] + '" rel="noopener">' + s[2] + "</a>";
  }).join("");

  var CHEV = '<svg class="rd-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
  var ARROW_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>';
  var CREST = '<img src="assets/img/logo-mark.png" alt="" width="50" height="30">' +
    '<span><b>John J. Byrne Community Center</b><small>Uniondale · Est. 1986</small></span>';

  /* ---------- Design Review dock: floating bottom pill ----------
     Prev / next arrows step through the templates; the middle button opens a
     menu of all of them. Hiding it is remembered; a small pill brings it back. */
  function reviewBar() {
    var slot = document.getElementById("review-bar");
    if (!slot) return;
    var KEY = "byrne-review-bar-hidden";
    var list = TEMPLATES.filter(function (t) { return built(t.file) || t.live; });
    var idx = list.findIndex(function (t) { return t.file === current; });
    var cur = idx === -1 ? null : list[idx];
    var target = function (t) { return built(t.file) ? t.file : t.live; };
    var prev = list[(idx - 1 + list.length) % list.length];
    var next = list[(idx + 1) % list.length];

    var links = list.map(function (t) {
      var isCur = t.file === current;
      var title = built(t.file) ? "" : ' title="Template pending: opens the current live page"';
      return '<a href="' + target(t) + '"' + (isCur ? ' aria-current="page"' : "") + title + '><span class="rd-num">' + t.n + "</span>" + t.label + (built(t.file) ? "" : " (live)") + "</a>";
    }).join("");

    slot.outerHTML =
      '<aside class="review-dock" aria-label="Site tour" id="review-bar">' +
      '<a class="rd-step" href="' + target(prev) + '" aria-label="Previous page design: ' + prev.label + '">' + ARROW_L + "</a>" +
      '<button class="rd-toggle" type="button" aria-expanded="false" aria-controls="rd-menu">' +
      '<span class="rd-dot" aria-hidden="true"></span><span class="rd-label">Site tour</span>' +
      '<span class="rd-current">' + (cur ? cur.n + " " + cur.label : "Site tour") + "</span>" + CHEV + "</button>" +
      '<a class="rd-step" href="' + target(next) + '" aria-label="Next page design: ' + next.label + '">' + ARROW_R + "</a>" +
      '<button class="rd-close" type="button" aria-label="Hide site tour bar">' + ICON.close + "</button>" +
      '<nav class="rd-menu" id="rd-menu" aria-label="Page designs" hidden><span class="rd-head">The Byrne Center website: 10 page designs</span>' + links + "</nav>" +
      "</aside>";

    var dock = document.getElementById("review-bar");
    var toggle = dock.querySelector(".rd-toggle");
    var menu = dock.querySelector(".rd-menu");
    var restore = document.createElement("button");
    restore.className = "rb-restore";
    restore.type = "button";
    restore.textContent = "Site tour";
    restore.setAttribute("aria-label", "Show the site tour bar");

    function setMenu(open) { menu.hidden = !open; toggle.setAttribute("aria-expanded", open ? "true" : "false"); }
    toggle.addEventListener("click", function () { setMenu(menu.hidden); });
    document.addEventListener("click", function (e) { if (!dock.contains(e.target)) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { setMenu(false); toggle.focus(); } });

    function hide() { setMenu(false); dock.hidden = true; document.body.appendChild(restore); try { localStorage.setItem(KEY, "1"); } catch (e) {} }
    function show() { dock.hidden = false; restore.remove(); try { localStorage.removeItem(KEY); } catch (e) {} }
    dock.querySelector(".rd-close").addEventListener("click", hide);
    restore.addEventListener("click", show);
    var hidden = false;
    try { hidden = localStorage.getItem(KEY) === "1"; } catch (e) {}
    if (hidden) hide();
  }

  /* ---------- Utility bar + masthead (Concept 12 Botanical Library) ----------
     Moss utility line, then a sticky parchment masthead: nav left, crest
     centred, nav and Donate right. Below 1240px the navs fold into a menu. */
  function header() {
    var slot = document.getElementById("site-header");
    if (!slot) return;
    var item = function (n) {
      return '<li><a href="' + href(n.tpl, n.live) + '"' + (n.page === page ? ' aria-current="page"' : "") + ">" + n.label + "</a></li>";
    };
    var left = NAV.slice(0, 4).map(item).join("");
    var right = NAV.slice(4).map(item).join("");
    var all = NAV.map(item).join("");
    var donate = href("template-support.html", "https://byrncenter.org/donate/");
    var rsvp = href("template-event-detail.html", "https://community.byrncenter.org/event-registration");

    slot.outerHTML =
      '<div class="utility"><div class="container"><span>Free AI classes, Sundays Jan 10 to Feb 7, English and Spanish. <a href="' + rsvp + '">Reserve a seat</a></span>' +
      '<span class="r"><a href="tel:+15165548124">(516) 554-8124</a><span>Mon to Fri 11:00 AM to 1:30 PM</span></span></div></div>' +
      '<header class="site-header mast" id="top"><div class="container mast-in">' +
      '<nav class="mast-nav mast-l" aria-label="Main"><ul>' + left + "</ul></nav>" +
      '<a class="crest" href="index.html" aria-label="John J. Byrne Community Center, home">' + CREST + "</a>" +
      '<div class="mast-r"><nav class="mast-nav" aria-label="More"><ul>' + right + "</ul></nav>" +
      '<a class="btn btn-moss btn-donate" href="' + donate + '">Donate</a>' +
      '<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-nav" aria-label="Open menu">' + ICON.menu + "</button></div>" +
      "</div>" +
      '<nav class="mobile-nav" id="mobile-nav" aria-label="Mobile"><div class="container"><ul>' + all +
      '<li><a href="tel:+15165548124">Call (516) 554-8124</a></li></ul></div></nav>' +
      "</header>";

    var hdr = document.querySelector(".site-header");
    var onScroll = function () { hdr.classList.toggle("is-scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    var btn = hdr.querySelector(".menu-toggle");
    var mnav = document.getElementById("mobile-nav");
    btn.addEventListener("click", function () {
      var open = mnav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      btn.innerHTML = open ? ICON.close.replace('width="16" height="16"', 'width="20" height="20"') : ICON.menu;
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mnav.classList.contains("open")) { btn.click(); btn.focus(); }
    });
  }

  /* ---------- Footer: moss, crest + mission, three link columns (Concept 12) ---------- */
  function footer() {
    var slot = document.getElementById("site-footer");
    if (!slot) return;
    var links = function (items) {
      return items.map(function (i) { return '<a href="' + href(i[1], i[2]) + '">' + i[0] + "</a>"; }).join("");
    };
    var year = new Date().getFullYear();
    slot.outerHTML =
      '<footer class="site-footer full"><div class="container">' +
      '<div class="cols">' +
      '<div><a class="crest" href="index.html" aria-label="John J. Byrne Community Center, home">' + CREST + "</a>" +
      '<p class="mline">We believe in a future where families of all ages, religions, races, and nationalities come together to achieve their aspirations.</p>' +
      '<div class="social">' + socialHTML + "</div></div>" +
      '<div><h4>Visit</h4><address>' +
      '<a href="https://maps.google.com/?q=925+Jerusalem+Avenue+Uniondale+NY+11553">925 Jerusalem Avenue<br>Uniondale, NY 11553</a>' +
      '<a href="tel:+15165548124">(516) 554-8124</a>' +
      '<a href="mailto:info@byrncenter.org">info@byrncenter.org</a>' +
      "<span>Mail: P.O. Box 53, Uniondale, NY 11553</span></address></div>" +
      "<div><h4>Explore</h4>" + links([["About the Center", "template-about.html", "https://byrncenter.org/about/"], ["Programs", "template-program.html", "https://byrncenter.org/programs/"], ["Events calendar", "template-events.html", "https://byrncenter.org/events-calendar/"], ["News and stories", "template-blog-list.html", "https://byrncenter.org/blog/"], ["Business directory", "template-directory.html", "https://byrncenter.org/business-directory/"], ["Contact", "template-contact.html", "https://byrncenter.org/contact-us/"]]) + "</div>" +
      "<div><h4>Get involved</h4>" + links([["Make a donation", "template-support.html", "https://byrncenter.org/donate/"], ["Starlight Gala", "template-support.html", "https://byrncenter.org/gala/"], ["Become a member", "template-support.html", "https://byrncenter.org/become-a-member/"], ["Volunteer", "template-contact.html", "https://byrncenter.org/volunteer/"], ["Book an event", "template-contact.html", "https://community.byrncenter.org/event-space-request-form"]]) + "</div>" +
      "</div>" +
      '<div class="base"><span>© ' + year + " John J. Byrne Community Center · Uniondale Neighborhood Center, Inc. · 501(c)(3), EIN 11-2815433</span>" +
      '<ul><li><a href="https://byrncenter.org/privacy-policy/">Privacy Policy</a></li><li><a href="https://byrncenter.org/refund-policy/">Refund Policy</a></li></ul></div>' +
      "</div></footer>";
  }

  /* ---------- Template-aware links in page content ---------- */
  function tplLinks() {
    document.querySelectorAll("a[data-tpl]").forEach(function (a) {
      if (built(a.getAttribute("data-tpl"))) a.setAttribute("href", a.getAttribute("data-tpl"));
    });
  }

  /* ---------- Events page: category and language filter pills ---------- */
  function eventsFilter() {
    var cards = Array.prototype.slice.call(document.querySelectorAll("#event-list .ev2"));
    if (!cards.length) return;
    var state = { cat: "all", lang: "all" };
    var pills = document.querySelectorAll(".filter-sticky .pill[data-filter]");
    var groups = document.querySelectorAll("#event-list .month-group");
    var empty = document.getElementById("events-empty");
    var count = document.getElementById("events-count");

    function apply() {
      var shown = 0;
      cards.forEach(function (c) {
        var okCat = state.cat === "all" || c.getAttribute("data-cat") === state.cat;
        var okLang = state.lang === "all" || c.getAttribute("data-lang") === state.lang;
        var ok = okCat && okLang;
        c.hidden = !ok;
        if (ok) shown++;
      });
      groups.forEach(function (g) {
        g.hidden = !g.querySelector(".ev2:not([hidden])");
      });
      if (empty) empty.classList.toggle("show", shown === 0);
      if (count) count.textContent = shown + (shown === 1 ? " event" : " events");
    }

    pills.forEach(function (p) {
      p.addEventListener("click", function () {
        var kind = p.getAttribute("data-filter");
        state[kind] = p.getAttribute("data-value");
        document.querySelectorAll('.filter-sticky .pill[data-filter="' + kind + '"]').forEach(function (b) {
          b.setAttribute("aria-pressed", b === p ? "true" : "false");
        });
        apply();
      });
    });

    var jump = document.getElementById("month-jump");
    if (jump) {
      jump.addEventListener("change", function () {
        var el = document.getElementById(jump.value);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    apply();
  }

  /* ---------- News list filter pills ---------- */
  function newsFilter() {
    var items = Array.prototype.slice.call(document.querySelectorAll("[data-news-list] .news-item"));
    if (!items.length) return;
    var pills = document.querySelectorAll("[data-news-filter]");
    var empty = document.getElementById("news-empty");
    pills.forEach(function (p) {
      p.addEventListener("click", function () {
        var v = p.getAttribute("data-news-filter");
        pills.forEach(function (b) { b.setAttribute("aria-pressed", b === p ? "true" : "false"); });
        var shown = 0;
        items.forEach(function (it) {
          var ok = v === "all" || it.getAttribute("data-cat") === v;
          it.hidden = !ok;
          if (ok) shown++;
        });
        if (empty) empty.classList.toggle("show", shown === 0);
      });
    });
  }

  /* ---------- Directory search ---------- */
  function directorySearch() {
    var form = document.getElementById("biz-form");
    if (!form) return;
    var q = document.getElementById("biz-q");
    var cat = document.getElementById("biz-cat");
    var town = document.getElementById("biz-town");
    var items = Array.prototype.slice.call(document.querySelectorAll(".biz-item"));
    var empty = document.getElementById("biz-empty");
    var count = document.getElementById("biz-count");
    function run() {
      var term = (q.value || "").trim().toLowerCase();
      var c = cat.value, t = town.value, shown = 0;
      items.forEach(function (it) {
        var text = (it.getAttribute("data-name") + " " + it.textContent).toLowerCase();
        var ok = (!term || text.indexOf(term) !== -1) && (c === "all" || it.getAttribute("data-cat") === c) && (t === "all" || it.getAttribute("data-town") === t);
        it.hidden = !ok;
        if (ok) shown++;
      });
      if (empty) empty.classList.toggle("show", shown === 0);
      if (count) count.textContent = shown + (shown === 1 ? " business" : " businesses");
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); run(); });
    [q, cat, town].forEach(function (el) { el.addEventListener("input", run); el.addEventListener("change", run); });
    run();
  }

  /* ---------- Contact page tabs ---------- */
  function contactTabs() {
    var list = document.querySelector(".tabs[role=tablist]");
    if (!list) return;
    var tabs = Array.prototype.slice.call(list.querySelectorAll("[role=tab]"));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
    function select(i, focus, updateHash) {
      tabs.forEach(function (t, j) {
        var on = j === i;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.setAttribute("tabindex", on ? "0" : "-1");
        if (panels[j]) panels[j].hidden = !on;
      });
      if (focus) tabs[i].focus();
      if (updateHash && history.replaceState) history.replaceState(null, "", "#" + tabs[i].getAttribute("data-hash"));
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i, false, true); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); select((i + 1) % tabs.length, true, true); }
        if (e.key === "ArrowLeft") { e.preventDefault(); select((i - 1 + tabs.length) % tabs.length, true, true); }
        if (e.key === "Home") { e.preventDefault(); select(0, true, true); }
        if (e.key === "End") { e.preventDefault(); select(tabs.length - 1, true, true); }
      });
    });
    var h = (location.hash || "").replace("#", "");
    var idx = tabs.findIndex(function (t) { return t.getAttribute("data-hash") === h; });
    select(idx === -1 ? 0 : idx, false, false);
  }

  /* ---------- Support page: frequency and amount toggles ---------- */
  function giveToggles() {
    document.querySelectorAll(".freq, .amounts").forEach(function (group) {
      var btns = group.querySelectorAll("button");
      btns.forEach(function (b) {
        b.addEventListener("click", function () {
          btns.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); });
        });
      });
    });
  }

  /* ---------- Share: copy link ---------- */
  function copyLink() {
    var btn = document.getElementById("copy-link");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var done = function () { btn.setAttribute("aria-label", "Link copied"); btn.classList.add("copied"); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(location.href).then(done, function () {});
      }
    });
  }

  /* ---------- Approval Hub: URL index search ---------- */
  function hubUrlSearch() {
    var q = document.getElementById("url-q");
    if (!q) return;
    var sel = document.getElementById("url-tpl");
    var rows = Array.prototype.slice.call(document.querySelectorAll(".url-table tbody tr"));
    var count = document.getElementById("url-shown");
    function run() {
      var term = (q.value || "").trim().toLowerCase();
      var t = sel.value, shown = 0;
      rows.forEach(function (r) {
        var ok = (!term || r.textContent.toLowerCase().indexOf(term) !== -1) && (t === "all" || r.getAttribute("data-tpl-id") === t);
        r.hidden = !ok;
        if (ok) shown++;
      });
      if (count) count.textContent = "Showing " + shown + " of " + rows.length + " pages";
    }
    q.addEventListener("input", run);
    sel.addEventListener("change", run);
    run();
  }

  /* ---------- V2 generic pill filter: [data-filter-for="<grid id>"] ---------- */
  function pillFilter() {
    document.querySelectorAll("[data-filter-for]").forEach(function (bar) {
      var grid = document.getElementById(bar.getAttribute("data-filter-for"));
      if (!grid) return;
      var pills = bar.querySelectorAll("[data-value]");
      var items = grid.querySelectorAll("[data-cat]");
      var empty = document.getElementById(bar.getAttribute("data-filter-for") + "-empty");
      pills.forEach(function (p) {
        p.addEventListener("click", function () {
          var v = p.getAttribute("data-value"), shown = 0;
          pills.forEach(function (b) { b.setAttribute("aria-pressed", b === p ? "true" : "false"); });
          items.forEach(function (it) {
            var ok = v === "all" || (" " + it.getAttribute("data-cat") + " ").indexOf(" " + v + " ") !== -1;
            it.hidden = !ok;
            if (ok) shown++;
          });
          if (empty) empty.classList.toggle("show", shown === 0);
        });
      });
    });
  }


  /* ---------- Click-to-play YouTube facades ----------
     [data-yt] (Concept 12: swaps the iframe into [data-yt-frame]) and
     [data-video] (older cards: swaps it into .vc-media). youtube-nocookie. */
  function ytFrame(id, title) {
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
    f.title = title || "YouTube video";
    f.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");
    f.setAttribute("allowfullscreen", "");
    f.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0";
    return f;
  }
  function youtubeFacade() {
    document.querySelectorAll("[data-yt]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        el.removeAttribute("href");
        var box = el.querySelector("[data-yt-frame]") || el;
        if (getComputedStyle(box).position === "static") box.style.position = "relative";
        box.innerHTML = "";
        box.appendChild(ytFrame(el.getAttribute("data-yt"), el.getAttribute("aria-label")));
      }, { once: true });
    });
    document.querySelectorAll("[data-video]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        var id = el.getAttribute("data-video");
        var media = el.querySelector(".vc-media");
        if (!id || !media) return;
        if (e) e.preventDefault();
        if (getComputedStyle(media).position === "static") media.style.position = "relative";
        media.innerHTML = "";
        media.appendChild(ytFrame(id, el.getAttribute("data-title")));
      }, { once: true });
    });
  }

  reviewBar();
  header();
  footer();
  tplLinks();
  eventsFilter();
  newsFilter();
  directorySearch();
  contactTabs();
  giveToggles();
  copyLink();
  hubUrlSearch();
  pillFilter();
  youtubeFacade();
})();
