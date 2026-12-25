import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export async function openPage(page, path) {
  await page.goto(path);
  await page.waitForFunction(() => window.lpReady);
}

export async function mountPattern(page, name, content, { lang = 'en', state } = {}) {
  await openPage(page, `/${name}/${lang}.html`);
  await page.evaluate(async ({ name, content, lang, state }) => {
    const { render } = await import(`/patterns/${name}/render.js`);
    const { enhance } = await import(`/patterns/${name}/enhance.js`);
    const { strings } = await import(`/patterns/${name}/strings.js`);
    window.lpInstances.forEach(instance => instance.destroy());
    document.querySelector('main').innerHTML = render(content, strings[lang], { id: 'custom', lang });
    enhance(document.querySelector('[data-lp-pattern]'), {
      content, strings: strings[lang],
      state: state === undefined ? undefined : { read: () => state, write: () => {} }
    });
  }, { name, content, lang, state });
}

export async function scan(page) {
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
}

export async function observeEveryChange(page) {
  await page.evaluate(() => {
    window.lpStatusObserver?.disconnect();
    window.lpAnnouncements = [];
    window.lpStatusObserver = new MutationObserver(records => {
      for (const record of records) window.lpAnnouncements.push(record.target.textContent);
    });
    window.lpStatusObserver.observe(document.querySelector('[role="status"]'), { childList: true, characterData: true, subtree: true });
  });
}

export async function observeMessages(page) {
  await page.evaluate(() => {
    window.lpAnnouncements = [];
    const status = document.querySelector('[role="status"]');
    new MutationObserver(() => {
      if (status.textContent) window.lpAnnouncements.push(status.textContent);
    }).observe(status, { childList: true, characterData: true, subtree: true });
  });
}

export async function overflowing(page, tags) {
  return page.evaluate(tags => {
    const clipped = [...document.querySelectorAll(`.lp :is(${tags})`)].filter(el => {
      if (!el.getClientRects().length || el.closest('.lp-visually-hidden')) return false;
      const rect = el.getBoundingClientRect();
      return rect.left < 0 || rect.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2;
    }).map(el => el.outerHTML.slice(0, 120));
    return { page: document.documentElement.scrollWidth - innerWidth, clipped };
  }, tags);
}
