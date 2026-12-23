import { test, expect } from '@playwright/test';

async function open(page, name) {
  await page.goto(`/${name}/en.html`);
  await page.waitForFunction(() => window.lpReady);
}
const events = page => page.evaluate(() => window.lpEvents);

test('hint ladder: each check in the page reports one answer, with its try and hints', async ({ page }) => {
  await open(page, 'hint-ladder');
  const first = page.locator('[data-lp-first]'), second = page.locator('[data-lp-follow-up]');
  await first.locator('[data-lp-check]').click();
  await first.locator('input[value="monday"]').check();
  await first.locator('[data-lp-check]').click();
  await page.locator('[data-lp-hint]').click();
  await page.locator('[data-lp-hint]').click();
  await first.locator('input[value="wednesday"]').check();
  await first.locator('[data-lp-check]').click();
  await second.locator('input[value="friday"]').check();
  await second.locator('[data-lp-check]').click();
  expect(await events(page)).toEqual([
    { type: 'answered', item: 'first', response: 'monday', correct: false, try: 1, help: 0 },
    { type: 'answered', item: 'first', response: 'wednesday', correct: true, try: 2, help: 2 },
    { type: 'answered', item: 'second', response: 'friday', correct: false, try: 1, help: 0 }
  ]);
});

test('estimate magnitude: the check in the page reports every range once', async ({ page }) => {
  await open(page, 'estimate-magnitude');
  for (const band of await page.getByRole('slider').all()) {
    await band.focus();
    await page.keyboard.press('Home');
  }
  expect(await events(page)).toEqual([]);
  await page.locator('[data-lp-check]').click();
  expect((await events(page)).map(({ item, try: count, help }) => ({ item, count, help }))).toEqual([1, 2, 3].map(index => ({ item: `question-${index}`, count: 1, help: 0 })));
});
