import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { described } from '../../scripts/describe.mjs';

const theme = await readFile(new URL('../fixtures/theme.css', import.meta.url), 'utf8');
const rgb = hex => `rgb(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;
const allowed = [...theme.matchAll(/#[0-9a-f]{6}/g)].map(([hex]) => rgb(hex));

async function strays(page, name, sample) {
  await page.addInitScript(value => { window.lpSeed = value; }, sample);
  await page.goto(`/${name}/en.html`);
  await page.waitForFunction(() => window.lpReady);
  await page.addStyleTag({ content: theme });
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished)));
  return page.locator(`[data-lp-pattern="${name}"]`).evaluate((root, allowed) => {
    const found = new Set();
    for (const node of [root, ...root.querySelectorAll('*')]) {
      if (!node.getClientRects().length) continue;
      const style = getComputedStyle(node);
      const used = [['color', style.color], ['background', style.backgroundColor]];
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (style[`border${side}Style`] !== 'none' && style[`border${side}Width`] !== '0px') used.push(['border', style[`border${side}Color`]]);
      for (const [part, value] of used) if (value !== 'rgba(0, 0, 0, 0)' && !allowed.includes(value)) found.add(`${node.className || node.localName} ${part} ${value}`);
      if (!style.fontFamily.startsWith('Georgia')) found.add(`${node.className || node.localName} font ${style.fontFamily}`);
    }
    return [...found];
  }, allowed);
}

for (const name of await described()) {
  const { states } = JSON.parse(await readFile(new URL(`../../patterns/${name}/interaction.json`, import.meta.url), 'utf8'));
  for (const [id, { sample }] of Object.entries(states)) {
    test(`${name}: one theme file sets every colour and font in "${id}"`, async ({ page }) => {
      expect(await strays(page, name, sample)).toEqual([]);
      const scan = await new AxeBuilder({ page }).include(`[data-lp-pattern="${name}"]`).withRules(['color-contrast']).analyze();
      expect(scan.violations).toEqual([]);
      await page.screenshot({ path: test.info().outputPath(`${name}-${id}.png`), fullPage: true });
    });
  }
}

test('a colour written into a pattern stylesheet is caught', async ({ page }) => {
  await page.route('**/patterns/estimate-magnitude/pattern.css', async route => {
    const response = await route.fetch(), body = await response.text();
    expect(body).toContain('border: 2px solid var(--lp-accent)');
    await route.fulfill({ response, body: body.replace('border: 2px solid var(--lp-accent)', 'border: 2px solid #2c55c9') });
  });
  expect(await strays(page, 'estimate-magnitude', null)).toEqual(['lp-estimate-magnitude-band border rgb(44, 85, 201)']);
});
