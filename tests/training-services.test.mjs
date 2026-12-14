import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = file => readFile(new URL('../' + file, import.meta.url), 'utf8');

test('public consulting copy and metadata contain no rates or package offers', async () => {
  for (const file of ['index.html', 'es/index.html', 'contact.html', 'es/contact.html', 'ai-consulting.html']) {
    const source = await read(file);
    assert.doesNotMatch(source, /(?:\$|€|£|&#0*36;|&dollar;|%24|USD)\s*[\d.,]+|\b(?:pricing|prices?|packages?|rates?|fees?|precios?|tarifas?|paquetes?|priceCurrency|priceRange|priceSpecification|monthly plan|plan mensual)\b|free one.hour|clase gratuita/iu, file);
  }
});

test('both languages describe practice, ongoing support and installation', async () => {
  for (const lang of ['', 'es/']) {
    const markup = await read(lang + 'index.html');
    const services = markup.match(/<ul class="steps">[\s\S]*?<\/ul>/)?.[0];
    assert.ok(services);
    assert.equal((services.match(/<h3>/g) ?? []).length, 3);
    assert.match(services, lang ? /semana después/ : /week later/);
    assert.match(services, lang ? /manten/i : /maintain|maintenance|keep the connection working/i);
    assert.match(services, lang ? /IA local/i : /local (?:AI|model)/i);
    assert.match(markup, lang ? /href="\/es\/contact/ : /href="\/contact/);
  }
});
