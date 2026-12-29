#!/usr/bin/env python3
"""Regression checks for the consulting offer and bilingual homepages."""

from pathlib import Path
import subprocess
import unittest

from bs4 import BeautifulSoup
from check_site import (
    BANNED, CONSULTING_PRICE_BANNED, CONSULTING_PRICE_PAGES, PUBLIC_OFFER_BANNED,
    check_link, document, redirect_rules, route,
)

ROOT = Path(__file__).resolve().parents[1]
OFFER_PAGES = ('index.html', 'es/index.html', 'terms.html', 'contact.html', 'ai-consulting.html')
FOOTER_PAGES = (*OFFER_PAGES, 'about.html', 'privacy.html', 'case-studies/index.html', 'testimonials.html')


def read(name):
    return BeautifulSoup((ROOT / name).read_text(), 'html.parser')


def quotes(page, selector):
    return [quote.get_text() for quote in page.select(selector)]


class OfferTests(unittest.TestCase):
    def test_retired_plans_and_anchor_are_absent_from_public_pages(self):
        for path in ROOT.rglob('*.html'):
            parts = path.relative_to(ROOT).parts
            if parts[0] == 'demos' or any(part.startswith('.') for part in parts):
                continue
            with self.subTest(page='/'.join(parts)):
                self.assertNotRegex(path.read_text(), PUBLIC_OFFER_BANNED)

    def test_consulting_pages_have_no_public_prices(self):
        for name in sorted(CONSULTING_PRICE_PAGES):
            with self.subTest(page=name):
                markup = (ROOT / name).read_text()
                self.assertNotRegex(markup, CONSULTING_PRICE_BANNED)
                if name in OFFER_PAGES:
                    self.assertNotRegex(markup, BANNED)
                self.assertEqual(len(read(name).select('h1')), 1)

    def test_home_calls_to_action_and_work_note(self):
        for name, label in (
            ('index.html', 'See how a session works'), ('es/index.html', 'Mira cómo trabajamos'),
        ):
            with self.subTest(page=name):
                soup = read(name)
                self.assertIsNone(soup.select_one('#pricing'))
                primary, secondary = soup.select('.hero-actions a')
                self.assertEqual(primary['href'], '/es/contact' if name.startswith('es/') else '/contact')
                self.assertIsNotNone(soup.select_one('#what-i-do h2#workshop-title'))
                self.assertEqual(primary['href'], soup.select_one('#what-i-do a')['href'])
                self.assertIsNotNone(read(primary['href'][1:] + '.html').select_one('a.offer-btn[href^="mailto:"][href*="body="]'))
                self.assertEqual(secondary['href'], '#what-i-do')
                self.assertEqual(secondary.get_text(), label)
                self.assertIsNone(soup.select_one('.practice, .lesson, [data-reply]'))
                self.assertIsNotNone(soup.select_one('#how-it-works .steps + .steps-note'))

    def test_retired_essays(self):
        rules = redirect_rules()
        for slug, target in (('/writing/who-gets-the-hour', '/writing/'),
                             ('/es/quien-gana-esa-hora', '/es/')):
            self.assertFalse((ROOT / (slug[1:] + '.html')).exists())
            for suffix in ('', '/', '.html'):
                self.assertIn([slug + suffix, target, '301!'], rules)
            for name in ('index.html', 'es/index.html', 'writing.html', 'writing/index.html',
                         'writing/ai-isnt-going-to-replace-you.html', 'sitemap.xml'):
                self.assertNotIn(slug, (ROOT / name).read_text(), name)

    def test_spanish_section_parity_and_original_quotes(self):
        english, spanish = read('index.html'), read('es/index.html')
        self.assertEqual(spanish.html['lang'], 'es')
        self.assertEqual([sec.get('id') for sec in english.select('main > section')],
                         [sec.get('id') for sec in spanish.select('main > section')])
        self.assertEqual(len(english.select('.faq-item')), 6)
        self.assertEqual(len(spanish.select('.faq-item')), 6)
        self.assertEqual(len(spanish.select('#testimonials article')), 6)
        self.assertEqual(len(spanish.select('#engineering article')), 6)
        self.assertEqual(quotes(english, '#testimonials .q'), quotes(spanish, '#testimonials .q[lang=en]'))
        for name, selector in (('index.html', '#testimonials .q'), ('testimonials.html', '.tst-quote')):
            prior = subprocess.check_output(['git', 'show', f'a2843d17:{name}'], cwd=ROOT, text=True)
            self.assertEqual(quotes(BeautifulSoup(prior, 'html.parser'), selector), quotes(read(name), selector))

    def test_navigation_and_footer(self):
        for name in FOOTER_PAGES:
            with self.subTest(page=name):
                soup = read(name)
                links = {a['href'] for a in soup.select('footer a[href]')}
                for path in ('/case-studies/', '/privacy', '/terms'):
                    self.assertTrue({path, path[1:] + '.html'} & links, (path, links))
                resources = soup.select('.nav-resources .nav-submenu a')
                self.assertEqual(resources[0]['href'], '/case-studies/')
                self.assertEqual(len(resources), 5)
                for link in resources:
                    self.assertNotRegex(link['href'], r'snapshots|newsletter')

    def test_routes(self):
        rules = redirect_rules()
        for source, target in (
            ('/pricing', '/#what-i-do'), ('/pricing/', '/#what-i-do'),
            ('/consulting', '/'), ('/consulting/', '/'), ('/case-study', '/case-studies/'),
        ):
            self.assertIn([source, target, '301'], rules)
            self.assertIsNone(check_link('/', source, rules))
        for page in OFFER_PAGES:
            for _, href in document(ROOT / page).links:
                self.assertIsNone(check_link(route(page), href, rules), (page, href))


if __name__ == '__main__':
    unittest.main()
