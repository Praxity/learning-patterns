import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { icons } from '../lib/icons.js';

const patterns = new URL('../patterns/', import.meta.url);
const keepsWork = ['first-answer'];
const labels = { en: { clears: 'Start over', keeps: 'Try again' }, fr: { clears: 'Recommencer', keeps: 'Réessayer' } };

function violations(name, markup, { clears, keeps }) {
  const buttons = [...markup.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)]
    .map(match => ({ content: match[1], label: match[1].replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim() }));
  return buttons.flatMap(({ content, label }) => {
    if (label === keeps && !keepsWork.includes(name)) return [`${name}: ${keeps} must keep the work`];
    if (label === keeps && !content.includes(icons['arrow-back-up'])) return [`${name}: ${keeps} uses the arrow icon`];
    if (label === clears && !content.includes(icons.refresh)) return [`${name}: ${clears} uses the refresh icon`];
    return [];
  });
}

for (const name of await readdir(patterns)) test(`${name}: only a button that keeps the work says Try again, and each button has its icon`, async () => {
  const base = new URL(`${name}/`, patterns);
  const { render } = await import(new URL('render.js', base));
  const { strings } = await import(new URL('strings.js', base));
  for (const lang of ['en', 'fr']) {
    const content = JSON.parse(await readFile(new URL(`examples/${lang}.json`, base)));
    assert.deepEqual(violations(name, render(content, strings[lang], { id: 'rule', lang }), labels[lang]), []);
  }
});

test('the rule catches a clearing button labelled Try again and a wrong icon', () => {
  assert.equal(violations('planted', `<button>${icons['arrow-back-up']}Try again</button>`, labels.en).length, 1);
  assert.equal(violations('planted', `<button>${icons['arrow-back-up']}<span>Start over</span></button>`, labels.en).length, 1);
  assert.equal(violations('planted', `<button>${icons.refresh}Start over</button>`, labels.en).length, 0);
});
