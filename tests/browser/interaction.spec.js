import { test, expect } from '@playwright/test';
import { described } from '../../scripts/describe.mjs';
import { interactionWalker } from './walk-interaction.js';
import { PATHS } from './interaction-paths.js';

async function open(page, name, lang) {
  await page.goto(`/${name}/${lang}.html`);
  await page.waitForFunction(() => window.lpReady);
}

for (const name of await described()) for (const lang of ['en', 'fr']) {
  test(`${name}: every outcome in the description happens when it says (${lang})`, async ({ page }) => {
    await open(page, name, lang);
    await (await interactionWalker(page, name, lang)).walk(PATHS[name]);
  });
  test(`${name}: each sample opens its state and reports nothing (${lang})`, async ({ page }) => {
    const { states, stateNow } = await interactionWalker(page, name, lang);
    for (const [id, { sample }] of Object.entries(states)) {
      const seeded = await page.addInitScript(value => { window.lpSeed = value; }, sample);
      await open(page, name, lang);
      expect(await stateNow()).toEqual([id]);
      expect(await page.evaluate(() => window.lpEvents)).toEqual([]);
      await seeded?.dispose?.();
    }
  });
}

const planted = [
  { name: 'hint-ladder', file: 'record.js', from: 'help: now.hints', to: 'help: 0', error: /tries and hints for "first"/, what: 'hints left out of the record' },
  { name: 'hint-ladder', file: 'logic.js', from: 'state.tries.length === 0,', to: 'false,', error: /every hint is open and no option has been checked/, what: 'the worked answer opening before a try' },
  { name: 'estimate-magnitude', file: 'enhance.js', from: 'if (touched[index]) return [];', to: 'return [];', error: /a range has not been set/, what: 'Check accepting a range nobody set' }
];
for (const { name, file, from, to, error, what } of planted) {
  test(`${name}: the walk catches ${what}`, async ({ page }) => {
    await page.route(`**/patterns/${name}/${file}`, async route => {
      const response = await route.fetch(), body = await response.text();
      expect(body).toContain(from);
      await route.fulfill({ response, body: body.replace(from, to) });
    });
    await open(page, name, 'en');
    await expect((await interactionWalker(page, name, 'en')).walk(PATHS[name])).rejects.toThrow(error);
  });
}
