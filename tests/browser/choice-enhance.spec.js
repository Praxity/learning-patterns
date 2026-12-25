import { test, expect } from '@playwright/test';

for (const name of ['dont-know', 'test-out']) for (const wrapper of ['div', 'fieldset']) {
  test(`${name} rejects a choice nested in an unexpected ${wrapper}`, async ({ page }) => {
    await page.goto(`/${name}/en.html`);
    await page.waitForFunction(() => window.lpReady);
    const error = await page.evaluate(({ wrapper }) => {
      window.lpInstances.forEach(instance => instance.destroy());
      const row = document.querySelector('fieldset.lp-choices .lp-choice');
      const nested = document.createElement(wrapper);
      row.replaceWith(nested);
      nested.append(row);
      try {
        window.lpEnhance();
        return null;
      } catch (error) {
        return error.message;
      }
    }, { wrapper });
    expect(error).toBe(`Invalid ${name} ${wrapper === 'fieldset' ? 'questions' : 'choice'} markup`);
  });
}
