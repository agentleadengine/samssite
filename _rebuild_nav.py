#!/usr/bin/env python3
"""Rebuild the site-wide top nav: fresh markup + init JS on every HTML page.

Replaces whatever <nav class="topbar">...</nav> block currently exists and the
nav-init <script> block that was previously injected.

Nav layout (consulting-first, one consistent menu on every page):
    Home   About   Expertise   Classes   Resources v   Contact
where Resources folds the whole knowledge base into one dropdown.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent

# -----------------------------------------------------------------------------
# Resources dropdown: the knowledge base, folded into a single simple menu.
# Each entry is (label, href) pointing at that section's landing page.
# -----------------------------------------------------------------------------
RESOURCES = [
    ("Case studies", "case-studies/"),
    ("White papers", "index.html#papers"),
    ("Framework", "framework/index.html"),
    ("Playbooks", "playbooks/index.html"),
    ("Writing", "writing.html"),
]


def rel_prefix(html_path: Path) -> str:
    rel = html_path.relative_to(ROOT)
    depth = len(rel.parts) - 1
    return "../" * depth


SPANISH = {
    "Home": "Inicio", "About": "Sobre mí", "Expertise": "Experiencia", "Classes": "Clases",
    "Resources": "Recursos", "Contact": "Contacto", "Toggle menu": "Menú",
    "Case studies": "Casos de estudio", "White papers": "Artículos técnicos",
    "Framework": "Marco de trabajo", "Playbooks": "Guías", "Writing": "Artículos",
}


def build_nav(R: str, spanish: bool = False) -> str:
    def label(text: str) -> str:
        return SPANISH[text] if spanish else text

    home = "/es/" if spanish else f"{R}index.html"
    papers = "/es/#papers" if spanish else f"{R}index.html#papers"
    lines = [
        '<nav class="topbar"><div class="topbar-inner">',
        f'<a href="{home}" class="logo"><img class="brand-logo" src="{R}logo.png" alt="Samuel Ochoa"></a>',
        f'<button class="hamburger" type="button" aria-label="{label("Toggle menu")}" aria-controls="site-nav-links" aria-expanded="false"><span></span><span></span><span></span></button>',
        '<div class="nav-links" id="site-nav-links">',
        f'<a href="{home}" class="nav-link">{label("Home")}</a>',
        f'<a href="{R}about.html" class="nav-link">{label("About")}</a>',
        f'<a href="{R}expertise/index.html" class="nav-link">{label("Expertise")}</a>',
        f'<a href="{"/es/" if spanish else "/"}#classes" class="nav-link">{label("Classes")}</a>',
        # Resources dropdown - knowledge base folded into one menu
        '<div class="nav-group nav-resources">',
        f'<a href="{R}framework/index.html" class="nav-link nav-has-submenu">{label("Resources")}</a>',
        f'<span class="nav-link nav-mobile-label">{label("Resources")}</span>',
        '<div class="nav-submenu">',
    ]
    for text, href in RESOURCES:
        target = papers if text == "White papers" else f"/{href}" if text == "Case studies" else f"{R}{href}"
        lines.append(f'<a href="{target}">{label(text)}</a>')
    lines.append('</div></div>')

    # Simple links
    lines.append(f'<a href="{R}contact.html" class="nav-link">{label("Contact")}</a>')

    lines.append('</div>')  # nav-links
    lines.append('</div></nav>')
    return "\n".join(lines)


NAV_SCRIPT = """<script>
(function(){
  const bar = document.querySelector('nav.topbar');
  if (!bar || bar.dataset.navInit) return;
  bar.dataset.navInit = '1';

  const OPEN_DELAY = 120;   // ms - hover intent
  const CLOSE_DELAY = 450;  // ms - forgiving close
  const isMobile = () => window.matchMedia('(max-width: 960px)').matches;

  const hamb = bar.querySelector('.hamburger');
  const links = bar.querySelector('.nav-links');
  const groups = Array.from(bar.querySelectorAll('.nav-group'));

  // --- Mobile hamburger ---------------------------------------------------
  if (hamb && links) {
    hamb.addEventListener('click', function(e) {
      e.stopPropagation();
      const open = bar.classList.toggle('nav-open');
      hamb.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // --- Per-group hover-intent open/close ---------------------------------
  groups.forEach(function(group) {
    let openTimer = null;
    let closeTimer = null;

    const open = () => {
      clearTimeout(closeTimer); closeTimer = null;
      if (openTimer) return;
      openTimer = setTimeout(() => {
        groups.forEach(g => { if (g !== group) g.classList.remove('is-open'); });
        group.classList.add('is-open');
        openTimer = null;
      }, OPEN_DELAY);
    };
    const close = () => {
      clearTimeout(openTimer); openTimer = null;
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => {
        group.classList.remove('is-open');
        closeTimer = null;
      }, CLOSE_DELAY);
    };
    const cancelClose = () => { clearTimeout(closeTimer); closeTimer = null; };

    // Keyboard focus opens the same desktop menu without requiring hover.
    group.addEventListener('focusin', () => {
      if (isMobile()) return;
      clearTimeout(closeTimer);
      groups.forEach(g => { if (g !== group) g.classList.remove('is-open'); });
      group.classList.add('is-open');
    });
    group.addEventListener('focusout', (e) => {
      if (!isMobile() && !group.contains(e.relatedTarget)) {
        clearTimeout(openTimer); openTimer = null;
        group.classList.remove('is-open');
      }
    });

    // Desktop: hover opens, mouseleave closes after delay
    group.addEventListener('mouseenter', () => { if (!isMobile()) open(); });
    group.addEventListener('mouseleave', () => { if (!isMobile()) close(); });
    // If cursor re-enters while closing, cancel the close
    group.addEventListener('pointerenter', () => { if (!isMobile()) cancelClose(); });

    // Click trigger: mobile toggles accordion; desktop follows the link
    const trigger = group.querySelector('.nav-has-submenu');
    if (trigger) {
      trigger.addEventListener('click', function(e) {
        if (isMobile()) {
          e.preventDefault();
          const wasOpen = group.classList.contains('is-open');
          groups.forEach(g => g.classList.remove('is-open'));
          if (!wasOpen) group.classList.add('is-open');
        }
      });
    }
  });

  // --- Mega menu (legacy): swap right-panel content on category hover -----
  // No-op now that Resources is a simple dropdown, but harmless if any
  // mega markup lingers on a not-yet-rebuilt page.
  const megaCats = bar.querySelectorAll('.nav-mega-cats .nav-cat');
  const megaPanels = bar.querySelectorAll('.nav-mega-content .nav-cat-panel');
  let catTimer = null;
  megaCats.forEach(function(cat) {
    cat.addEventListener('mouseenter', function() {
      clearTimeout(catTimer);
      const id = cat.dataset.cat;
      catTimer = setTimeout(() => {
        megaCats.forEach(c => c.classList.toggle('is-active', c.dataset.cat === id));
        megaPanels.forEach(p => p.classList.toggle('is-active', p.dataset.cat === id));
      }, 80); // snappier than top-level hover intent
    });
  });

  // --- Close menu when a leaf link is clicked ----------------------------
  if (links) {
    links.querySelectorAll('a').forEach(function(a) {
      if (a.classList.contains('nav-has-submenu')) return;
      if (a.classList.contains('nav-cat')) return; // cat label also navigates, but don't auto-close
      a.addEventListener('click', function() {
        bar.classList.remove('nav-open');
        if (hamb) hamb.setAttribute('aria-expanded', 'false');
        groups.forEach(g => g.classList.remove('is-open'));
      });
    });
  }

  // --- Close on outside click ---------------------------------------------
  document.addEventListener('click', function(e) {
    if (!bar.contains(e.target)) {
      bar.classList.remove('nav-open');
      if (hamb) hamb.setAttribute('aria-expanded', 'false');
      groups.forEach(g => g.classList.remove('is-open'));
    }
  });

  // --- Escape key closes everything ---------------------------------------
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      const focusedGroup = groups.find(g => g.contains(document.activeElement));
      if (isMobile() && hamb && bar.classList.contains('nav-open')) hamb.focus();
      else if (focusedGroup) focusedGroup.querySelector('.nav-has-submenu').focus();
      bar.classList.remove('nav-open');
      if (hamb) hamb.setAttribute('aria-expanded', 'false');
      groups.forEach(g => g.classList.remove('is-open'));
    }
  });
})();
</script>"""


# Matches the full <nav class="topbar">...</nav> block, greedy across newlines.
NAV_RE = re.compile(r'<nav\s+class="topbar">.*?</nav>', re.DOTALL | re.IGNORECASE)

# Matches the existing nav-init <script>...</script> block.
# The script we previously injected contains the unique phrase "dataset.navInit".
SCRIPT_RE = re.compile(r'<script>\s*\(function\(\)\{[^<]*?dataset\.navInit[\s\S]*?</script>', re.IGNORECASE)

replaced_nav = 0
replaced_script = 0
scanned = 0

for html in sorted(ROOT.rglob("*.html")):
    # Leave private client work, standalone funnels and noindex pages alone.
    rel = html.relative_to(ROOT)
    if rel.as_posix() in {"audit.html", "links.html", "thanks-ghl.html", "thanks-ai.html", "thanks-web.html", "gracias.html"}:
        continue
    if rel.parts[0] in {"wallder", "playbook"} or any(part.lower().startswith("zack") for part in rel.parts):
        continue
    text = html.read_text(encoding="utf-8")
    if re.search(r"""<meta\b(?=[^>]*name=["']robots["'])(?=[^>]*noindex)""", text, re.I):
        continue
    scanned += 1
    orig = text
    if not NAV_RE.search(text):
        continue

    R = rel_prefix(html)
    new_nav = build_nav(R, spanish=rel.as_posix() == "es/index.html")

    if NAV_RE.search(text):
        text = NAV_RE.sub(lambda _m: new_nav, text, count=1)
        if text != orig:
            replaced_nav += 1

    # Existing nav scripts already support the hamburger and desktop dropdown.
    if "dataset.navInit" not in text and "</body>" in text:
        text = text.replace("</body>", NAV_SCRIPT + "\n</body>", 1)
        replaced_script += 1

    text = text.replace(
        "      if (focusedGroup) focusedGroup.querySelector('.nav-has-submenu').focus();",
        "      if (isMobile() && hamb && bar.classList.contains('nav-open')) hamb.focus();\n"
        "      else if (focusedGroup) focusedGroup.querySelector('.nav-has-submenu').focus();",
    )

    if text != orig:
        html.write_text(text, encoding="utf-8")

print(f"Scanned: {scanned} | nav replaced: {replaced_nav} | script replaced: {replaced_script}")
