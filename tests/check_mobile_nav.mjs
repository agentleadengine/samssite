import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [outDir, selectedBrowser = 'chrome', ...capturePages] = process.argv.slice(2);
if (!outDir) throw new Error('Usage: node tests/check_mobile_nav.mjs <output-directory> [chrome|firefox]');
const visualQA = process.env.VISUAL_QA_DIR || resolve(homedir(), 'tools/visual-qa');
const { withSite } = await import(pathToFileURL(resolve(visualQA, 'site.mjs')).href);
const pages = [
  '/', 'es/', 'about.html', 'contact.html', 'ai-consulting.html', 'case-studies/',
  'terms.html', 'privacy.html', 'links.html', 'testimonials.html', 'now.html',
  'case-studies/agencyzoom-automation.html', 'case-studies/free-lead-engine.html',
  'case-studies/voice-intake.html', 'papers/agent-board/', 'ai.html', 'ghl.html',
  'snapshots.html', 'newsletter.html', 'writing.html', 'uses.html', 'queva-os.html',
];
const resources = ['Case studies', 'White papers', 'Framework', 'Playbooks', 'Writing'];
const sizes = [[390, 844], [1280, 800], [1440, 900]];

await mkdir(outDir, { recursive: true });

await withSite({ dir: '.', pages: pages.join(','), browser: selectedBrowser }, async ({ page, base }) => {
  const localURL = path => new URL(path, base).href;
  const screenshotPages = capturePages.length ? capturePages : pages;
  const translateRequests = [];
  page.on('request', request => {
    if (new URL(request.url()).hostname === 'translate.google.com') translateRequests.push(request.url());
  });

  await page.context().addCookies([{ name: 'googtrans', value: '/en/es', url: base.href }]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(localURL('case-studies/'));
  assert.equal((await page.context().cookies()).some(cookie => cookie.name === 'googtrans'), false);
  assert.equal(await page.getByRole('link', { name: 'Ver en español' }).getAttribute('href'), '/es/');

  for (const name of resources) {
    await page.goto(localURL('case-studies/'));
    const toggle = page.getByRole('button', { name: 'Toggle menu' });
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    const panel = await page.locator('#site-nav-links').boundingBox();
    assert.ok(panel && panel.y + panel.height >= 844, 'Open menu must cover the page below the header');
    const group = page.locator('.nav-resources .nav-submenu');
    const links = group.getByRole('link');
    assert.deepEqual(await links.allTextContents(), resources);
    const link = group.getByRole('link', { name, exact: true });
    const target = await link.evaluate(element => element.href);
    const box = await link.boundingBox();
    assert.ok(box && box.height >= 44 && box.y + box.height <= 844, `Bad mobile tap target: ${name}`);
    if (name === resources[0]) {
      await page.screenshot({ path: resolve(outDir, `mobile-menu-${selectedBrowser}.png`) });
      await link.focus();
      await page.keyboard.press('Escape');
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      assert.equal(await toggle.evaluate(el => el === document.activeElement), true);
      await toggle.press('Enter');
    }
    await link.click();
    await page.waitForURL(target);
    assert.equal(await page.locator('h1').count(), 1);
    const fragment = new URL(target).hash;
    if (fragment) assert.equal(await page.locator(fragment).count(), 1);
  }

  await page.goto(localURL('es/'));
  const spanishToggle = page.getByRole('button', { name: 'Menú', exact: true });
  await spanishToggle.press('Enter');
  const spanishLinks = page.locator('.nav-resources .nav-submenu').getByRole('link');
  assert.deepEqual(await spanishLinks.allTextContents(),
    ['Casos de estudio', 'Artículos técnicos', 'Marco de trabajo', 'Guías', 'Artículos']);
  assert.ok(await spanishLinks.first().isVisible());
  await page.screenshot({ path: resolve(outDir, `mobile-menu-es-${selectedBrowser}.png`) });
  await spanishToggle.press('Escape');
  assert.equal(await spanishToggle.getAttribute('aria-expanded'), 'false');

  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(localURL('es/'), { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => document.fonts.ready);
  const workLink = page.locator('.hero-actions').getByRole('link', { name: 'Mira lo que construyo' });
  const labelLines = await workLink.evaluate(button => {
    const range = document.createRange();
    range.selectNodeContents(button);
    return range.getClientRects().length;
  });
  assert.equal(labelLines, 1, 'Spanish work CTA should fit at 320px');
  await page.locator('.hero-actions').screenshot({ path: resolve(outDir, `spanish-hero-actions-${selectedBrowser}-320.png`) });
  await workLink.click();
  await page.waitForURL(localURL('es/#what-i-do'));
  assert.ok(await page.locator('#what-i-do').isVisible());

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(localURL('case-studies/'));
  const trigger = page.getByRole('link', { name: 'Resources', exact: true });
  const firstResource = page.locator('.nav-resources .nav-submenu').getByRole('link', { name: 'Case studies' });
  await trigger.hover();
  await firstResource.click({ trial: true });
  await page.locator('h1').hover();
  await trigger.focus();
  await page.keyboard.press('Tab');
  assert.equal(await firstResource.evaluate(el => el === document.activeElement), true);

  for (const [width, height] of sizes) {
    for (const route of screenshotPages) {
      if (width === 1440 && !['/', 'es/'].includes(route)) continue;
      await page.setViewportSize({ width, height });
      const response = await page.goto(localURL(route), { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200, route);
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${route} overflows at ${width}`);
      const slug = route === '/' ? 'home' : route.replace(/\.html$|\/$/g, '').replaceAll('/', '-');
      await page.screenshot({ path: resolve(outDir, `${selectedBrowser}-${slug}-${width}.png`), fullPage: true });
    }
  }

  assert.deepEqual(translateRequests, []);
});

console.log(`PASS: ${selectedBrowser} mobile links, keyboard, desktop hover, language link, and ${capturePages.length || pages.length} pages at 390 and 1280 px`);
