#!/usr/bin/env python3
"""Regression checks for the consulting offer and bilingual homepages."""

from pathlib import Path
import json
import re
import subprocess
import unittest

from bs4 import BeautifulSoup
from check_site import BANNED, check_link, document, redirect_rules, route

ROOT = Path(__file__).resolve().parents[1]
OFFER_PAGES = ('index.html', 'es/index.html', 'terms.html', 'contact.html', 'ai-consulting.html')
FOOTER_PAGES = (*OFFER_PAGES, 'about.html', 'privacy.html', 'case-studies/index.html', 'testimonials.html')
TIERS = {'One Workflow Build': 1000, 'Part-Time AI Consultant': 1500, 'Part-Time Plus': 2500}


def read(name):
    return BeautifulSoup((ROOT / name).read_text(), 'html.parser')


def quotes(page, selector):
    return [quote.get_text() for quote in page.select(selector)]


class OfferTests(unittest.TestCase):
    def test_contract(self):
        contract = json.loads((ROOT / 'offer-contract.json').read_text())
        flat, monthly, plus = contract['tiers']
        self.assertEqual({tier['name']: tier['price_usd'] for tier in contract['tiers']}, TIERS)
        self.assertEqual([tier['billing'] for tier in contract['tiers']], ['flat', 'monthly', 'monthly'])
        self.assertEqual((flat['workflows'], monthly['workflows_per_month'], plus['workflows_per_month']), (1, 1, 2))
        self.assertEqual(flat['upfront_fraction'], 0.5)
        self.assertTrue(monthly['most_popular'])
        self.assertEqual(contract['workflow_definition'], {
            'triggers': 1, 'maximum_connected_tools': 3, 'finished_results': 1,
        })
        self.assertEqual(contract['monthly_terms'], {
            'commitment': 'month to month', 'cancel_before': 'the next month',
            'upkeep_for_workflows_built': True, 'weekly_working_call_minutes': 30,
            'reply_by': 'next business day', 'additional_response_time_sla': False,
        })
        self.assertTrue(contract['client_owns_accounts_workflows_and_data'])
        self.assertTrue(contract['client_pays_vendors_directly'])
        self.assertEqual(contract['human_approval_required'], ['customer-facing actions', 'actions that move money'])
        self.assertEqual(contract['in_person_states'], ['NY', 'NJ', 'PA', 'MA', 'CT'])
        self.assertEqual(contract['remote_region'], 'US')
        self.assertEqual(contract['languages'], ['English', 'Spanish'])
        self.assertEqual(contract['contact_email'], 'sam@samuelochoa.com')
        self.assertEqual(contract['contact_path'], '/contact')
        self.assertEqual(contract['primary_cta'], 'Book a 15 minute call')
        self.assertEqual(contract['queva']['url'], 'https://meetqueva.com')

    def test_public_prices_and_stale_copy(self):
        price_pattern = r'\$[\d,]+'
        expected = [f'${price:,}' for price in TIERS.values()]
        for name in OFFER_PAGES:
            with self.subTest(page=name):
                self.assertIsNone(BANNED.search((ROOT / name).read_text()))
                soup = read(name)
                pricing = soup.select_one('#pricing') or soup.main
                self.assertEqual(re.findall(price_pattern, pricing.get_text()), expected)
                if name != 'es/index.html':
                    for tier in TIERS:
                        self.assertIn(tier, pricing.get_text())
                self.assertEqual(len(soup.select('main h1')), 1)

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
            ('/pricing', '/#pricing'), ('/pricing/', '/#pricing'),
            ('/consulting', '/'), ('/consulting/', '/'), ('/case-study', '/case-studies/'),
        ):
            self.assertIn([source, target, '301'], rules)
            self.assertIsNone(check_link('/', source, rules))
        for page in OFFER_PAGES:
            for _, href in document(ROOT / page).links:
                self.assertIsNone(check_link(route(page), href, rules), (page, href))


if __name__ == '__main__':
    unittest.main()
