import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const theme = await readFile(new URL('../fixtures/theme.css', import.meta.url), 'utf8');
const rgb = hex => `rgb(${[1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)).join(', ')})`;
const allowed = [...theme.matchAll(/#[0-9a-f]{6}/g)].map(([hex]) => rgb(hex));

const SAVED = {
  'hint-ladder': {
    first: { tries: ['monday'], opened: 1, followUp: null },
    second: { tries: ['monday', 'wednesday'], opened: 1, followUp: null },
    done: { tries: ['monday', 'wednesday'], opened: 1, followUp: 'tuesday' }
  },
  'estimate-magnitude': {
    estimating: { ranges: [0, 4, 4], touched: [true, false, false], shown: false },
    checked: { ranges: [0, 4, 8], touched: [true, true, true], shown: true }
  }
};

async function strays(page, name, saved) {
  await page.addInitScript(value => { window.lpSeed = value; }, saved);
  await page.goto(`/${name}/en.html`);
  await page.waitForFunction(() => window.lpReady);
  await page.addStyleTag({ content: theme });
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished)));
  return page.locator(`[data-lp-pattern="${name}"]`).evaluate((root, allowed) => {
    const found = new Set();
    for (const node of [root, ...root.querySelectorAll('*')]) {
      if (!node.getClientRects().length) continue;
      const style = getComputedStyle(node);
      if (style.opacity === '0') continue;
      const used = [['color', style.color], ['background', style.backgroundColor]];
      for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (style[`border${side}Style`] !== 'none' && style[`border${side}Width`] !== '0px') used.push(['border', style[`border${side}Color`]]);
      for (const [part, value] of used) if (value !== 'rgba(0, 0, 0, 0)' && !allowed.includes(value)) found.add(`${node.className || node.localName} ${part} ${value}`);
      if (!style.fontFamily.startsWith('Georgia')) found.add(`${node.className || node.localName} font ${style.fontFamily}`);
    }
    return [...found];
  }, allowed);
}

for (const [name, states] of Object.entries(SAVED)) {
  for (const [id, saved] of Object.entries(states)) {
    test(`${name}: one theme file sets every colour and font in "${id}"`, async ({ page }) => {
      expect(await strays(page, name, saved)).toEqual([]);
      const scan = await new AxeBuilder({ page }).include(`[data-lp-pattern="${name}"]`).withRules(['color-contrast']).analyze();
      expect(scan.violations).toEqual([]);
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
