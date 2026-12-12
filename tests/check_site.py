#!/usr/bin/env python3
"""Check internal destinations and tag nesting on changed static pages."""

import argparse
from functools import lru_cache
from html.parser import HTMLParser
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
BASE = 'a2843d17'
SITE = 'https://samuelochoa.com'
VOID = set('area base br col embed hr img input link meta param source track wbr'.split())
OPTIONAL = {
    'li': {'li'}, 'dt': {'dt', 'dd'}, 'dd': {'dt', 'dd'},
    'option': {'option', 'optgroup'}, 'optgroup': {'optgroup'},
    'thead': {'tbody', 'tfoot'}, 'tbody': {'tbody', 'tfoot'},
    'tr': {'tr'}, 'td': {'td', 'th', 'tr'}, 'th': {'td', 'th', 'tr'},
    'p': set('address article aside blockquote div dl fieldset footer form h1 h2 h3 h4 h5 h6 header hr main nav ol p pre section table ul'.split()),
}


class Document(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.links = []
        self.anchors = set()
        self.stack = []
        self.errors = []
        self.feed(path.read_text())
        self.close()
        self.errors.extend(f'{line}: unclosed <{tag}>' for tag, line in self.stack)

    def attributes(self, tag, raw):
        attrs = dict(raw)
        if 'id' in attrs:
            self.anchors.add(attrs['id'])
        if tag == 'a' and 'name' in attrs:
            self.anchors.add(attrs['name'])
        for attr in ('href', 'src', 'poster', 'action'):
            if attrs.get(attr):
                self.links.append((self.getpos()[0], attrs[attr]))

    def handle_starttag(self, tag, attrs):
        self.attributes(tag, attrs)
        while self.stack and tag in OPTIONAL.get(self.stack[-1][0], ()):
            self.stack.pop()
        if tag not in VOID:
            self.stack.append((tag, self.getpos()[0]))

    def handle_startendtag(self, tag, attrs):
        self.attributes(tag, attrs)

    def handle_endtag(self, tag):
        if tag in VOID:
            self.errors.append(f'{self.getpos()[0]}: unexpected </{tag}>')
            return
        while self.stack and self.stack[-1][0] != tag and self.stack[-1][0] in OPTIONAL:
            self.stack.pop()
        if self.stack and self.stack[-1][0] == tag:
            self.stack.pop()
        else:
            expected = self.stack[-1][0] if self.stack else 'nothing'
            self.errors.append(f'{self.getpos()[0]}: unexpected </{tag}> while <{expected}> is open')


@lru_cache(maxsize=None)
def document(path):
    return Document(path)


def changed_pages():
    output = subprocess.check_output(
        ['git', 'diff', '--name-only', '--diff-filter=ACMR', BASE, '--', '*.html'],
        cwd=ROOT, text=True,
    )
    return output.splitlines()


def route(name):
    if name == 'index.html':
        return '/'
    if name.endswith('/index.html'):
        return '/' + name.removesuffix('index.html')
    return '/' + name


def redirect_rules():
    return [line.split()[:3] for line in (ROOT / '_redirects').read_text().splitlines()
            if line.strip() and not line.startswith('#')]


def static_file(path):
    local = ROOT / path.lstrip('/')
    candidates = [local, local / 'index.html']
    if not path.endswith('/'):
        candidates.append(local.with_name(local.name + '.html'))
    return next((candidate for candidate in candidates if candidate.is_file()), None)


def check_link(base, href, rules):
    resolved = urlsplit(urljoin(SITE + base, href))
    visited = set()
    while resolved.scheme in ('http', 'https') and resolved.hostname in ('samuelochoa.com', 'www.samuelochoa.com'):
        path = unquote(resolved.path) or '/'
        fragment = unquote(resolved.fragment)
        target = static_file(path)
        for source, destination, status in rules:
            if target and not status.endswith('!'):
                continue
            if source == path:
                redirect = destination
                break
            if source.endswith('/*') and path.startswith(source[:-1]):
                redirect = destination.replace(':splat', path[len(source) - 1:])
                break
        else:
            if not target:
                return 'missing destination'
            if fragment and target.suffix == '.html' and fragment not in document(target).anchors:
                return f'missing anchor #{fragment} in {target.relative_to(ROOT)}'
            return None
        if path in visited:
            return 'redirect loop'
        visited.add(path)
        new_url = urlsplit(urljoin(SITE, redirect))
        resolved = new_url._replace(fragment=new_url.fragment or resolved.fragment)
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', choices=('links', 'html', 'banned'), required=True)
    parser.add_argument('pages', nargs='*')
    args = parser.parse_args()
    pages = args.pages or changed_pages()
    rules = redirect_rules()
    failures = []
    for name in pages:
        path = ROOT / name
        if args.check == 'html':
            failures.extend(f'{name}:{error}' for error in document(path).errors)
        elif args.check == 'links':
            for line, href in document(path).links:
                error = check_link(route(name), href, rules)
                if error:
                    failures.append(f'{name}:{line}: {href}: {error}')
        else:
            markup = path.read_text()
            if name == 'papers/agent-board/index.html':
                markup = markup.replace('formerly Agent Board', '', 1)
            patterns = [BANNED if name in OFFER_PAGES else BANNED_SITEWIDE]
            if not name.startswith('demos/'):
                patterns.append(PUBLIC_OFFER_BANNED)
            if name in CONSULTING_PRICE_PAGES:
                patterns.append(CONSULTING_PRICE_BANNED)
            for match in (match for pattern in patterns for match in pattern.finditer(markup)):
                line = markup.count('\n', 0, match.start()) + 1
                failures.append(f'{name}:{line}: {match[0]}')
    print('\n'.join(failures) if failures else f'PASS: {args.check} on {len(pages)} pages')
    if failures:
        print(f'{len(failures)} findings across {len(pages)} pages')
    return bool(failures)


BANNED = re.compile(
    r'[\u2013\u2014]|&[mn]dash;|&#(?:821[12]|x201[34]);|Agent Board|Independent AI researcher'
    r'|\$(?:99|199|349|125)\b|\$400 setup|Managed Queva|QUEVA OS|sam@agentleadengine\.com'
    r'|2-hour|30 days free', re.I,
)

# Old offer prices are only banned where Sam's own offer is described; library pages quote
# third-party tool prices (for example Moz at $99/mo) that must stay as written.
OFFER_PAGES = {
    'index.html', 'es/index.html', 'es/contact.html', 'about.html', 'contact.html', 'ai-consulting.html',
    'terms.html', 'privacy.html', 'links.html', 'now.html', 'testimonials.html', 'work.html',
    'case-studies/index.html', 'case-studies/agencyzoom-automation.html',
    'case-studies/free-lead-engine.html', 'case-studies/voice-intake.html',
    'queva/index.html', 'queva/es/index.html', 'queva-os.html', 'ai.html', 'ghl.html',
}
BANNED_SITEWIDE = re.compile(
    r'[\u2013\u2014]|&[mn]dash;|&#(?:821[12]|x201[34]);|Agent Board|Independent AI researcher'
    r'|Managed Queva|QUEVA OS|sam@agentleadengine\.com', re.I,
)
PUBLIC_OFFER_BANNED = re.compile(
    r'\b(?:part[-\s]time (?:plus|ai consultant)|one workflow build|'
    r'consultor[ií]a (?:de IA )?a tiempo parcial(?: plus)?)\b|'
    r'#pricing\b|\bid\s*=\s*["\']pricing["\']', re.I,
)
CONSULTING_PRICE_PAGES = {
    'index.html', 'es/index.html', 'es/contact.html', 'ai-consulting.html', 'contact.html',
    'now.html', 'terms.html', 'testimonials.html',
}
CONSULTING_PRICE_BANNED = re.compile(
    r'(?:\$|\bUSD\s+)\s*\d|'
    r'\b(?:flat fee|tarifa fija|monthly plans?|plan(?:es)? mensual(?:es)?)\b', re.I,
)

if __name__ == '__main__':
    raise SystemExit(main())
