import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const english = JSON.parse(await readFile(new URL('../../patterns/highlight/examples/en.json', import.meta.url)));
const french = JSON.parse(await readFile(new URL('../../patterns/highlight/examples/fr.json', import.meta.url)));
const englishKey = JSON.parse(await readFile(new URL('../../patterns/highlight/examples/en-key.json', import.meta.url)));
const frenchKey = JSON.parse(await readFile(new URL('../../patterns/highlight/examples/fr-key.json', import.meta.url)));

test('scene has a title and centred file tile, with one task instruction', async ({ page }) => {
  for (const [lang, content, label] of [['en', english, 'Read and highlight'], ['fr', french, 'Lisez et surlignez']]) {
    await open(page, `/highlight/${lang}.html`);
    await expect(page.locator('.lp-scene-label')).toHaveCount(0);
    await expect(page.locator('.lp-stem')).toContainText(content.question);
    await expect(page.locator('.lp-run-in').filter({ hasText: lang === 'en' ? 'Highlight the passage that answers the question.' : 'Surlignez le passage qui répond à la question.' })).toHaveCount(0);
    await expect(page.locator('.lp-scene-title')).toHaveText(content.title);
    await expect(page.locator('.lp-scene-icon svg')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(1);
    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const geometry = await page.locator('.lp-scene').evaluate(el => {
        const scene = el.getBoundingClientRect(), card = el.parentElement.getBoundingClientRect();
        const tile = el.querySelector('.lp-scene-icon svg').getBoundingClientRect(), text = el.querySelector('div').getBoundingClientRect();
        const title = el.querySelector('.lp-scene-title'), centre = Math.min(text.height / 2, title.getBoundingClientRect().top - text.top + parseFloat(getComputedStyle(title).lineHeight));
        return [scene.left - card.left, card.right - scene.right, tile.top + tile.height / 2 - text.top - centre];
      });
      for (const difference of geometry) expect(Math.abs(difference)).toBeLessThanOrEqual(1);
    }
  }
});
const chunk = (page, id) => page.locator(`[data-lp-chunk="${id}"]`);
const feedback = (page, id) => chunk(page, id).locator('+ [data-lp-feedback]');

async function open(page, path = '/highlight/en.html') {
  await page.goto(path); await page.waitForFunction(() => window.lpReady);
}

async function observeStatus(page) {
  await page.evaluate(() => {
    window.lpAnnouncements = [];
    new MutationObserver(records => {
      for (const record of records) window.lpAnnouncements.push(record.target.textContent);
    }).observe(document.querySelector('[role="status"]'), { childList: true, characterData: true, subtree: true });
  });
}

async function mount(page, content, lang = 'en') {
  await page.evaluate(async ({ content, lang }) => {
    window.lpInstances[0].destroy();
    const { render } = await import('/patterns/highlight/render.js');
    const { enhance } = await import('/patterns/highlight/enhance.js');
    const { strings } = await import('/patterns/highlight/strings.js');
    const old = document.querySelector('[data-lp-pattern]');
    old.outerHTML = render(content, strings[lang], { id: 'mounted', lang });
    const root = document.querySelector('[data-lp-pattern]');
    let saved;
    const state = { read: () => saved, write: value => { saved = value; window.lpSaved = value; } };
    const instance = enhance(root, { content, strings: strings[lang], state });
    window.lpInstances = [instance];
    window.lpEnhance = () => enhance(root, { content, strings: strings[lang], state });
  }, { content, lang });
}

const punctuation = {
  mode: 'evidence', title: 'Une pause', question: 'Pourquoi revenir ?',
  paragraphs: [[
    { id: 'question', text: 'Pourquoi partir ?' },
    { id: 'answer', text: 'Voici : une pause; revenez!', key: true },
    { id: 'quote', text: 'Elle dit « je reviens ».' },
    { id: 'nbsp', text: 'Déjà\u00a0: «\u00a0oui\u00a0» et pourquoi\u00a0?' },
    { id: 'narrow', text: 'Déjà\u202f: «\u202foui\u202f» et pourquoi\u202f?' },
    { id: 'escaped', text: 'Elle dit : « <oui> & "merci" »!' }
  ]]
};
const formattedPunctuation = [
  'Pourquoi partir\u202f?',
  'Voici\u00a0: une pause\u202f; revenez\u202f!',
  'Elle dit « je reviens ».',
  'Déjà : « oui » et pourquoi ?',
  'Déjà : « oui » et pourquoi ?',
  'Elle dit : « <oui> & "merci" » !'
];

for (const lang of ['fr', 'fr-CA']) {
  test(`French punctuation enhances beside unchanged English with independent marks (${lang})`, async ({ page }) => {
    await open(page, '/highlight/two.html');
    await page.evaluate(async ({ content, lang }) => {
      window.lpInstances.forEach(instance => instance.destroy());
      const { render } = await import('/patterns/highlight/render.js');
      const { enhance } = await import('/patterns/highlight/enhance.js');
      const { strings } = await import('/patterns/highlight/strings.js');
      window.lpInstances = [...document.querySelectorAll('[data-lp-pattern]')].map((old, i) => {
        const locale = i === 0 ? lang : 'en';
        const ui = i === 0 ? strings.fr : strings.en;
        old.outerHTML = render(content, ui, { id: `punctuation-${i}`, lang: locale });
        const root = document.querySelectorAll('[data-lp-pattern]')[i];
        return enhance(root, { content, strings: ui });
      });
    }, { content: punctuation, lang });
    const roots = page.locator('[data-lp-pattern]');
    expect(await roots.first().locator('[data-lp-chunk]').allTextContents()).toEqual(formattedPunctuation);
    expect(await roots.nth(1).locator('[data-lp-chunk]').allTextContents()).toEqual(punctuation.paragraphs[0].map(chunk => chunk.text));
    await chunk(roots.first(), 'answer').press('Space');
    await roots.first().locator('[data-lp-check]').click();
    await expect(chunk(roots.first(), 'answer')).toHaveAttribute('data-lp-outcome', 'correct');
    await expect(chunk(roots.nth(1), 'answer')).toHaveAttribute('aria-pressed', 'false');
    await expect(roots.nth(1).getByRole('status')).toBeEmpty();
    await chunk(roots.nth(1), 'answer').click();
    await roots.nth(1).locator('[data-lp-check]').click();
    await expect(chunk(roots.nth(1), 'answer')).toHaveAttribute('data-lp-outcome', 'correct');
    expect(await roots.nth(1).locator('[data-lp-chunk]').allTextContents()).toEqual(punctuation.paragraphs[0].map(chunk => chunk.text));
  });
}

for (const replacement of ['Pourquoi rester\u202f?', 'Pourquoi partir ?']) {
  test(`French chunks enhance, but altered rendered text refuses: ${JSON.stringify(replacement)}`, async ({ page }) => {
    await open(page); await mount(page, punctuation, 'fr');
    expect(await page.locator('[data-lp-chunk]').allTextContents()).toEqual(formattedPunctuation);
    await page.evaluate(replacement => {
      window.lpInstances[0].destroy();
      document.querySelector('[data-lp-chunk]').textContent = replacement;
    }, replacement);
    await expect(page.evaluate(() => window.lpEnhance())).rejects.toThrow('Invalid highlight passage markup');
    await expect(page.locator('[data-lp-chunk][role]')).toHaveCount(0);
    await expect(page.locator('[data-lp-flow]')).toBeHidden();
    await expect(page.locator('[data-lp-fallback]')).toBeVisible();
  });
}

test('chunks flow like the source paragraphs across inline boundaries', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 }); await open(page);
  await page.evaluate(() => document.fonts.ready);
  const paragraphs = page.locator('[data-lp-passage] > p');
  await expect(paragraphs).toHaveCount(english.paragraphs.length);
  for (const [i, paragraph] of english.paragraphs.entries()) {
    await expect(paragraphs.nth(i)).toHaveText(paragraph.map(chunk => chunk.text).join(' '));
  }
  const lines = await page.locator('[data-lp-passage]').evaluate(passage => {
    const rects = id => {
      const range = document.createRange(); range.selectNodeContents(passage.querySelector(`[data-lp-chunk="${id}"]`));
      return [...range.getClientRects()].map(rect => ({ top: rect.top, right: rect.right, left: rect.left }));
    };
    return { first: rects('withdraw').at(-1), next: rects('actions')[0] };
  });
  expect(lines.next.top).toBeCloseTo(lines.first.top, 1);
  expect(lines.next.left).toBeGreaterThan(lines.first.right);
  const layout = () => paragraphs.evaluateAll(elements => elements.map(paragraph => {
    const bounds = paragraph.getBoundingClientRect();
    return { height: Math.round(bounds.height * 100) / 100, chunks: [...paragraph.querySelectorAll('[data-lp-chunk]')].map(chunk => {
      const range = document.createRange(); range.selectNodeContents(chunk);
      return [...range.getClientRects()].map(rect => [rect.left - bounds.left, rect.top - bounds.top, rect.width, rect.height].map(value => Math.round(value * 100) / 100));
    }) };
  }));
  const enhanced = await layout();
  await page.evaluate(() => window.lpInstances[0].destroy());
  expect(enhanced).toEqual(await layout());
});

test('question stems wrap as prose while headings stay balanced', async ({ page }) => {
  await open(page);
  if (await page.evaluate(() => CSS.supports('text-wrap', 'pretty'))) {
    await expect(page.locator('.lp-stem')).toHaveCSS('text-wrap', 'pretty');
  }
  if (await page.evaluate(() => CSS.supports('text-wrap', 'balance'))) {
    await expect(page.locator('h2')).toHaveCSS('text-wrap', 'balance');
  }
});

test('passage buttons support Tab through every chunk, arrow shortcuts and silent toggles', async ({ page }) => {
  await open(page); await observeStatus(page);
  const chunks = page.locator('[data-lp-chunk]');
  for (const [i, target] of (await chunks.all()).entries()) {
    await page.keyboard.press('Tab'); await expect(target).toBeFocused();
    const named = page.getByRole('button', { name: english.paragraphs.flat()[i].text, exact: true });
    await expect(named).toHaveAttribute('aria-pressed', 'false');
    const scroll = await page.evaluate(() => scrollY);
    await page.keyboard.press('Space'); await expect(named).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(100);
    expect(await page.evaluate(() => scrollY)).toBe(scroll);
    await page.keyboard.press('Enter'); await expect(named).toHaveAttribute('aria-pressed', 'false');
  }
  await page.keyboard.press('Tab'); await expect(page.locator('[data-lp-check]')).toBeFocused();
  await page.keyboard.press('Shift+Tab'); await expect(chunks.last()).toBeFocused();
  await page.keyboard.press('Home');
  await expect(chunks.first()).toBeFocused();
  const instructions = await chunks.first().getAttribute('aria-describedby');
  await expect(page.locator('[data-lp-passage]')).toHaveAttribute('aria-describedby', instructions);
  await expect(page.locator(`[id="${instructions}"]`)).toContainText('Select a passage to highlight it.');
  const outline = await chunks.first().evaluate(el => {
    const css = getComputedStyle(el); return [css.outlineWidth, css.outlineStyle, css.outlineOffset];
  });
  expect(outline).toEqual(['3px', 'solid', '2px']);
  for (const [key, index] of [['ArrowRight', 1], ['ArrowDown', 2], ['ArrowLeft', 1], ['ArrowUp', 0], ['ArrowLeft', english.paragraphs.flat().length - 1], ['Home', 0], ['End', english.paragraphs.flat().length - 1], ['ArrowRight', 0]]) {
    await page.keyboard.press(key); await expect(chunks.nth(index)).toBeFocused();
    await expect(page.locator('[data-lp-chunk][tabindex="-1"]')).toHaveCount(0);
  }
  await page.keyboard.press('Space'); await expect(chunks.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-lp-count]')).toHaveText('1 of 1 highlighted');
  await page.keyboard.press('Enter'); await expect(chunks.first()).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('a'); await expect(chunks.first()).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-lp-count]')).toHaveText('0 of 1 highlighted');
  await page.keyboard.press('Tab'); await expect(chunks.nth(1)).toBeFocused();
  expect(await page.evaluate(() => window.lpAnnouncements)).toEqual([]);
});

for (const [lang, message] of [['en', 'Highlight a passage first.'], ['fr', 'Surlignez d’abord un passage.']]) {
  test(`Check with nothing highlighted asks for a highlight and keeps the attempt open (${lang})`, async ({ page }) => {
    await open(page, `/highlight/${lang}.html`); await observeStatus(page);
    const check = page.locator('[data-lp-check]'), limit = page.locator('[data-lp-limit]');
    await check.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
    await expect(limit).toBeVisible(); await expect(limit).toHaveText(message);
    await expect(page.locator('[data-lp-outcome]')).toHaveCount(0);
    await expect(page.locator('[data-lp-summary]')).toBeHidden();
    await expect(check).toBeFocused();
    expect(await page.evaluate(() => window.lpAnnouncements)).toEqual([message]);
    expect(await page.evaluate(() => window.lpSaved)).toBeFalsy();
    await page.locator('[data-lp-chunk]').first().click();
    await expect(limit).toBeHidden();
    await expect(page.getByRole('status')).toHaveText('');
    await check.click();
    await expect(page.locator('[data-lp-summary]')).toBeVisible();
  });
}

test('an empty check saved by an earlier version still shows its result', async ({ page }) => {
  await page.addInitScript(() => { window.lpSeed = { marked: [], shown: true }; });
  await open(page);
  await expect(page.locator('[data-lp-summary]')).toHaveText('Passages found: 0 of 1.');
  await expect(page.locator('[data-lp-restart]')).toBeVisible();
});

test('evidence check puts authored and default feedback in place, locks marks, announces once without focus movement', async ({ page }) => {
  await open(page); await mount(page, { ...english, maxMarks: 2 }); await observeStatus(page);
  await chunk(page, 'actions').click(); await chunk(page, 'withdraw').click();
  await page.locator('[data-lp-check]').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('[data-lp-check]')).toBeHidden(); await expect(page.locator('[data-lp-restart]')).toBeFocused();
  await expect(feedback(page, 'actions')).toHaveText(`Incorrect. ${english.paragraphs.flat().find(c => c.id === 'actions').note}`);
  await expect(feedback(page, 'withdraw')).toHaveText(`Incorrect. ${english.paragraphs.flat().find(c => c.id === 'withdraw').note}`);
  await expect(feedback(page, 'ignored')).toHaveText('Correct answer');
  await expect(chunk(page, 'ignored')).toHaveAttribute('data-lp-outcome', 'missed');
  await expect(feedback(page, 'overwhelmed')).toBeHidden();
  await expect(page.locator('[data-lp-summary]')).toHaveText('Passages found: 0 of 1.');
  await expect(page.locator('[data-lp-count]')).toBeHidden();
  await expect(page.locator('[data-lp-chunk][aria-disabled="true"]')).toHaveCount(english.paragraphs.flat().length);
  const saved = { marked: ['withdraw', 'actions'], shown: true };
  expect(await page.evaluate(() => window.lpSaved)).toEqual(saved);
  await chunk(page, 'ignored').click({ force: true }); await chunk(page, 'ignored').focus();
  await page.keyboard.press('Space'); await page.keyboard.press('Enter');
  expect(await page.evaluate(() => window.lpSaved)).toEqual(saved);
  await expect(page.locator('[data-lp-check]')).toBeHidden();
  expect(await page.evaluate(() => window.lpAnnouncements)).toEqual(['Passages found: 0 of 1.']);
  await page.locator('[data-lp-restart]').click();
  await expect(page.locator('[data-lp-chunk]').first()).toBeFocused();
  await expect(page.locator('[data-lp-summary]')).toBeHidden(); await expect(page.locator('[data-lp-count]')).toBeVisible();
  await expect(page.locator('[data-lp-chunk][aria-pressed="true"]')).toHaveCount(0);
  await expect(page.locator('[data-lp-check]')).toBeVisible();
  expect(await page.evaluate(() => window.lpSaved)).toEqual({ marked: [], shown: false });
  await expect(page.getByRole('status')).toHaveText('');
  expect(await page.evaluate(() => window.lpAnnouncements.filter(Boolean))).toEqual(['Passages found: 0 of 1.']);
  await chunk(page, 'ignored').click(); await page.locator('[data-lp-check]').click();
  await expect(feedback(page, 'ignored')).toHaveText('Correct');
  await expect(chunk(page, 'ignored')).toHaveAttribute('data-lp-outcome', 'correct');
  expect(await page.evaluate(() => window.lpAnnouncements.filter(Boolean))).toEqual(['Passages found: 0 of 1.', 'Passages found: 1 of 1.']);
});

test('pointer toggles preserve server passage nodes, count marks and use a warm clone highlighter', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { window.lpPassage = document.querySelector('[data-lp-passage]'); window.lpChunk = document.querySelector('[data-lp-chunk]'); });
  await chunk(page, 'ignored').click(); await expect(page.locator('[data-lp-count]')).toHaveText('1 of 1 highlighted');
  const style = await chunk(page, 'ignored').evaluate(el => {
    const css = getComputedStyle(el); return { background: css.backgroundColor, clone: css.boxDecorationBreak || css.webkitBoxDecorationBreak };
  });
  expect(style).toEqual({ background: 'rgb(255, 228, 154)', clone: 'clone' });
  await chunk(page, 'ignored').click(); await expect(page.locator('[data-lp-count]')).toHaveText('0 of 1 highlighted');
  await page.locator('[data-lp-check]').click();
  expect(await page.evaluate(() => window.lpPassage === document.querySelector('[data-lp-passage]') && window.lpChunk === document.querySelector('[data-lp-chunk]'))).toBe(true);
});

for (const [lang, content, plural] of [
  ['en', english, 'You can highlight up to 2 passages. Remove a highlight to choose another.'],
  ['fr', french, "Vous pouvez surligner jusqu’à 2 passages. Enlevez un surlignage pour en choisir un autre."]
]) {
  for (const max of [2]) {
    test(`mark cap refuses pointer and keyboard additions, announces once and clears on removal (${lang}, ${max})`, async ({ page }) => {
      await open(page); await mount(page, { ...content, maxMarks: max }, lang);
      await page.evaluate(() => { window.lpWrites = []; window.lpInstances[0].destroy(); });
      await page.evaluate(async ({ content, lang }) => {
        const { enhance } = await import('/patterns/highlight/enhance.js'); const { strings } = await import('/patterns/highlight/strings.js');
        window.lpInstances = [enhance(document.querySelector('[data-lp-pattern]'), { content, strings: strings[lang], state: { read: () => null, write: value => window.lpWrites.push(value) } })];
      }, { content: { ...content, maxMarks: max }, lang });
      await observeStatus(page);
      await chunk(page, 'withdraw').click();
      if (max === 2) await chunk(page, 'actions').click();
      await expect(page.locator('[data-lp-count]')).toHaveText(lang === 'en' ? `${max} of ${max} highlighted` : `Passages surlignés : ${max} sur ${max}`);
      const writes = await page.evaluate(() => window.lpWrites.length);
      await chunk(page, 'ignored').click(); await chunk(page, 'ignored').focus();
      const message = plural;
      await expect(page.locator('[data-lp-limit]')).toHaveText(message);
      await expect(chunk(page, 'ignored')).toBeFocused();
      await page.keyboard.press('Space'); await page.keyboard.press('Enter');
      await expect(chunk(page, 'ignored')).toHaveAttribute('aria-pressed', 'false');
      expect(await page.evaluate(() => window.lpWrites.length)).toBe(writes);
      expect(await page.evaluate(() => window.lpAnnouncements)).toEqual([message]);
      const placement = await page.locator('[data-lp-limit]').evaluate(el => el.previousElementSibling.hasAttribute('data-lp-passage'));
      expect(placement).toBe(true);
      await chunk(page, 'withdraw').click();
      await expect(page.locator('[data-lp-limit]')).toBeHidden(); await expect(page.locator('[role="status"]')).toBeEmpty();
      await chunk(page, 'ignored').click(); await expect(chunk(page, 'ignored')).toHaveAttribute('aria-pressed', 'true');
      await chunk(page, 'withdraw').click(); await expect(page.locator('[data-lp-limit]')).toBeVisible();
      await page.locator('[data-lp-restart]').click(); await expect(page.locator('[data-lp-limit]')).toBeHidden();
      await expect(page.locator('[data-lp-count]')).toHaveText(lang === 'en' ? `0 of ${max} highlighted` : `Passages surlignés : 0 sur ${max}`);
    });
  }
}

for (const [lang, content] of [['en', english], ['fr', french]]) {
  test(`one allowed mark moves to the next chunk chosen by pointer or keyboard, without a limit message (${lang})`, async ({ page }) => {
    await open(page); await mount(page, content, lang); await observeStatus(page);
    await chunk(page, 'withdraw').click();
    await chunk(page, 'ignored').click();
    await expect(page.locator('[data-lp-chunk][aria-pressed="true"]')).toHaveCount(1);
    await expect(chunk(page, 'ignored')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-lp-limit]')).toBeHidden();
    expect(await page.evaluate(() => window.lpSaved)).toEqual({ marked: ['ignored'], shown: false });
    await chunk(page, 'actions').focus(); await page.keyboard.press('Space');
    await expect(chunk(page, 'actions')).toHaveAttribute('aria-pressed', 'true');
    await expect(chunk(page, 'ignored')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-lp-count]')).toHaveText(lang === 'en' ? '1 of 1 highlighted' : 'Passages surlignés : 1 sur 1');
    expect(await page.evaluate(() => window.lpSaved)).toEqual({ marked: ['actions'], shown: false });
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-lp-chunk][aria-pressed="true"]')).toHaveCount(0);
    expect(await page.evaluate(() => window.lpAnnouncements)).toEqual([]);
  });
}

test('mode defaults enforce target count for evidence and target count plus one for key ideas', async ({ page }) => {
  for (const [content, max] of [[english, 1], [(({ maxMarks, ...rest }) => rest)(englishKey), 3]]) {
    await open(page); await mount(page, content);
    const all = page.locator('[data-lp-chunk]');
    for (let i = 0; i <= max; i++) await all.nth(i).click();
    await expect(page.locator('[data-lp-chunk][aria-pressed="true"]')).toHaveCount(max);
    await expect(all.nth(max)).toHaveAttribute('aria-pressed', String(max === 1));
    await expect(page.locator('[data-lp-count]')).toHaveText(`${max} of ${max} highlighted`);
  }
});

test('over-limit saved state is ignored both before and after grading', async ({ page }) => {
  for (const shown of [false, true]) {
    await page.addInitScript(value => { window.lpSeed = value; }, { marked: ['ignored', 'actions'], shown });
    await open(page);
    await expect(page.locator('[data-lp-chunk][aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator('[data-lp-summary]')).toBeHidden(); await expect(page.locator('[role="status"]')).toBeEmpty();
  }
});

test('limit feedback clears on check and destroy, and missing limit markup fails before enhancement', async ({ page }) => {
  await open(page); await mount(page, { ...english, maxMarks: 2 }); await observeStatus(page);
  await chunk(page, 'withdraw').click(); await chunk(page, 'actions').click(); await chunk(page, 'ignored').click();
  await expect(page.locator('[data-lp-limit]')).toBeVisible();
  await page.locator('[data-lp-check]').click();
  await expect(page.locator('[data-lp-limit]')).toBeHidden();
  await expect(page.locator('[role="status"]')).toHaveText('Passages found: 0 of 1.');
  await page.locator('[data-lp-restart]').click();
  await chunk(page, 'withdraw').click(); await chunk(page, 'actions').click(); await chunk(page, 'ignored').click();
  await expect(page.locator('[data-lp-limit]')).toBeVisible();
  await page.evaluate(() => window.lpInstances[0].destroy());
  await expect(page.locator('[data-lp-limit]')).toBeHidden(); await expect(page.locator('[role="status"]')).toBeEmpty();
  await page.evaluate(() => document.querySelector('[data-lp-limit]').remove());
  await expect(page.evaluate(() => window.lpEnhance())).rejects.toThrow('Missing highlight markup: [data-lp-limit]');
  await expect(page.locator('[data-lp-flow]')).toBeHidden();
});

test('graded marks keep yellow non-targets, tint found targets and leave missed targets unhighlighted', async ({ page }) => {
  await open(page); await mount(page, englishKey);
  await chunk(page, 'withdraw').click(); await chunk(page, 'overwhelmed').click(); await page.locator('[data-lp-check]').click();
  const style = id => chunk(page, id).evaluate(el => { const css = getComputedStyle(el); return [css.backgroundColor, css.textDecorationLine, css.textDecorationStyle, css.textDecorationColor]; });
  expect(await style('overwhelmed')).toEqual(['rgb(255, 228, 154)', 'none', 'solid', 'rgb(22, 24, 29)']);
  expect(await style('withdraw')).toEqual(['rgb(230, 244, 238)', 'underline', 'solid', 'rgb(18, 112, 79)']);
  expect(await style('ignored')).toEqual(['rgba(0, 0, 0, 0)', 'underline', 'dashed', 'rgb(85, 92, 103)']);
  expect(await feedback(page, 'overwhelmed').evaluate(el => { const css = getComputedStyle(el); return [css.color, css.backgroundColor, css.fontSize]; })).toEqual(['rgb(22, 24, 29)', 'rgb(247, 248, 250)', '17px']);
  await expect(feedback(page, 'overwhelmed').locator('svg')).toHaveAttribute('aria-hidden', 'true');
});

for (const [lang, content, correct, wrong, missed, summary] of [
  ['en', englishKey, 'Correct', 'Incorrect', 'Correct answer', 'Key ideas found: 1 of 2.'],
  ['fr', frenchKey, 'Correct', 'Incorrect', 'Bonne réponse', 'Idées clés trouvées : 1 sur 2.']
]) {
  test(`key mode has inline success, neutral authored notes and dashed missed targets (${lang})`, async ({ page }) => {
    await open(page); await mount(page, content, lang);
    await chunk(page, 'withdraw').click(); await chunk(page, 'overwhelmed').click(); await page.locator('[data-lp-check]').click();
    await expect(feedback(page, 'withdraw')).toHaveText(correct);
    await expect(feedback(page, 'overwhelmed')).toHaveText(`${wrong}. ${content.paragraphs.flat().find(c => c.id === 'overwhelmed').note}`);
    await expect(feedback(page, 'ignored')).toHaveText(missed);
    await expect(page.locator('[data-lp-summary]')).toHaveText(summary);
    expect(await chunk(page, 'ignored').evaluate(el => getComputedStyle(el).textDecorationStyle)).toBe('dashed');
    for (const id of ['withdraw', 'overwhelmed', 'ignored']) await expect(feedback(page, id).locator('svg')).toHaveAttribute('aria-hidden', 'true');
  });
}

for (const [lang, content] of [['en', english], ['fr', french]]) {
  test(`no JavaScript is plain article plus native answer and all authored notes (${lang})`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false }); const page = await context.newPage();
    await page.goto(`/highlight/${lang}.html`);
    await expect(page.locator('[data-lp-passage]')).toHaveText(content.paragraphs.map(p => p.map(c => c.text).join(' ')).join(' '));
    await expect(page.locator('[data-lp-chunk][role]')).toHaveCount(0);
    await expect(page.locator('[data-lp-flow]')).toBeHidden();
    await page.locator('summary').click(); await expect(page.locator('details')).toHaveAttribute('open', '');
    await expect(page.locator('details')).toContainText(content.paragraphs.flat().find(c => c.id === 'ignored').text);
    for (const c of content.paragraphs.flat().filter(c => c.note)) await expect(page.locator('details')).toContainText(c.note);
    await context.close();
  });

  test(`320 CSS pixels, text spacing and 400 percent zoom preserve article and feedback (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 }); await open(page, `/highlight/${lang}.html`);
    await page.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}' });
    await chunk(page, 'actions').click(); await page.locator('[data-lp-check]').click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const problems = await page.evaluate(() => [...document.querySelectorAll('.lp-highlight p, .lp-highlight button, .lp-highlight h2')].filter(el => el.getClientRects().length && !el.matches('[role="status"]')).filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1).map(el => el.textContent));
    expect(problems).toEqual([]);
    await page.setViewportSize({ width: 1280, height: 1000 }); await page.addStyleTag({ content: 'html{zoom:4}' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(feedback(page, 'actions')).toBeVisible(); await expect(page.locator('[data-lp-summary]')).toBeVisible();
  });
}

test('French language and evidence feedback use French words and authored notes', async ({ page }) => {
  await open(page, '/highlight/fr.html'); await mount(page, { ...french, maxMarks: 2 }, 'fr');
  await expect(page.locator('[data-lp-pattern]')).toHaveAttribute('lang', 'fr');
  await expect(page.locator('.lp-stem')).toContainText(french.question);
  await chunk(page, 'ignored').click(); await chunk(page, 'overwhelmed').click(); await page.locator('[data-lp-check]').click();
  await expect(feedback(page, 'ignored')).toHaveText('Correct');
  await expect(feedback(page, 'overwhelmed')).toHaveText(`Incorrect. ${french.paragraphs.flat().find(c => c.id === 'overwhelmed').note}`);
  await expect(page.locator('[data-lp-summary]')).toHaveText('Passages trouvés : 1 sur 1.');
});

for (const shown of [false, true]) {
  test(`valid saved marks restore shown=${shown} without status or focus movement`, async ({ page }) => {
    await page.addInitScript(value => { window.lpSeed = value; }, { marked: ['ignored'], shown });
    await open(page);
    await expect(chunk(page, 'ignored')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-lp-count]')).toHaveText('1 of 1 highlighted');
    if (shown) { await expect(feedback(page, 'ignored')).toHaveText('Correct'); await expect(page.locator('[data-lp-summary]')).toBeVisible(); await expect(page.locator('[data-lp-count]')).toBeHidden(); }
    else await expect(page.locator('[data-lp-summary]')).toBeHidden();
    await expect(page.locator('[role="status"]')).toHaveText('');
    expect(await page.evaluate(() => document.activeElement.tagName)).toBe('BODY');
  });
}

test('invalid saved marks are ignored and repeated enhance returns the same instance', async ({ page }) => {
  await page.addInitScript(() => { window.lpSeed = { marked: ['unknown'], shown: true }; }); await open(page);
  await expect(page.locator('[data-lp-chunk][aria-pressed="true"]')).toHaveCount(0);
  expect(await page.evaluate(() => window.lpEnhance() === window.lpEnhance())).toBe(true);
  await observeStatus(page); await page.locator('[data-lp-check]').click();
  expect(await page.evaluate(() => window.lpAnnouncements)).toEqual(['Highlight a passage first.']);
});

test('destroy restores fallback and removes listeners; re-enhance survives repeated old destroy', async ({ page }) => {
  await open(page); await chunk(page, 'ignored').click(); await page.locator('[data-lp-check]').click();
  await page.evaluate(() => { window.lpOldInstance = window.lpInstances[0]; window.lpOldInstance.destroy(); });
  await expect(page.locator('[data-lp-flow]')).toBeHidden(); await expect(page.locator('[data-lp-fallback]')).toBeVisible();
  await expect(page.locator('[data-lp-passage]')).not.toHaveAttribute('aria-describedby');
  await expect(page.locator('[data-lp-chunk][role], [data-lp-chunk][tabindex], [data-lp-chunk][aria-pressed], [data-lp-chunk][aria-disabled], [data-lp-chunk][data-lp-outcome]')).toHaveCount(0);
  await expect(page.locator('[data-lp-feedback]:not([hidden])')).toHaveCount(0);
  await expect(page.locator('[role="status"]')).toHaveText('');
  await page.evaluate(() => { window.lpSaved = null; document.querySelector('[data-lp-check]').click(); });
  expect(await page.evaluate(() => window.lpSaved)).toBe(null);
  await page.evaluate(() => { window.lpEnhance(); window.lpOldInstance.destroy(); });
  await expect(page.locator('[data-lp-flow]')).toBeVisible(); await observeStatus(page);
  await page.locator('[data-lp-restart]').click(); await page.locator('[data-lp-check]').click();
  expect(await page.evaluate(() => window.lpAnnouncements)).toEqual(['Highlight a passage first.']);
});

test('two instances have unique IDs and independent marks and status', async ({ page }) => {
  await open(page, '/highlight/two.html');
  const ids = await page.locator('[id]').evaluateAll(elements => elements.map(el => el.id)); expect(new Set(ids).size).toBe(ids.length);
  const roots = page.locator('[data-lp-pattern]');
  await chunk(roots.first(), 'ignored').click(); await roots.first().locator('[data-lp-check]').click();
  await expect(roots.nth(1).locator('[data-lp-count]')).toHaveText('0 of 1 highlighted');
  await expect(roots.nth(1).locator('[role="status"]')).toHaveText('');
  await expect(roots.nth(1).locator('[data-lp-chunk][aria-disabled]')).toHaveCount(0);
  for (const root of await roots.all()) await expect(root.locator('[data-lp-chunk]').and(root.getByRole('button'))).toHaveCount(english.paragraphs.flat().length);
});

test('missing and reordered or mismatched passage markup throws before partial enhancement', async ({ page }) => {
  await open(page);
  await expect(page.evaluate(async content => {
    const { enhance } = await import('/patterns/highlight/enhance.js'); const { strings } = await import('/patterns/highlight/strings.js');
    enhance(document.createElement('section'), { content, strings: strings.en });
  }, english)).rejects.toThrow('Missing highlight markup: [data-lp-passage]');
  for (const violation of ['missing', 'identity', 'feedback', 'text', 'order']) {
    await open(page); await page.evaluate(violation => {
      window.lpInstances[0].destroy(); const first = document.querySelector('[data-lp-chunk]');
      if (violation === 'missing') first.remove();
      if (violation === 'identity') first.dataset.lpChunk = 'unknown';
      if (violation === 'feedback') first.nextElementSibling.remove();
      if (violation === 'text') first.textContent = 'Other text';
      if (violation === 'order') first.parentElement.append(first);
    }, violation);
    await expect(page.evaluate(() => window.lpEnhance())).rejects.toThrow('Invalid highlight passage markup');
    await expect(page.locator('[data-lp-flow]')).toBeHidden();
  }
});

for (const path of ['/highlight/en.html', '/highlight/fr.html', '/highlight/two.html']) {
  test(`axe at initial, marked and result stages: ${path}`, async ({ page }) => {
    await open(page, path);
    const scan = async () => expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
    await scan();
    for (const root of await page.locator('[data-lp-pattern]').all()) await chunk(root, 'ignored').click();
    await scan();
    for (const root of await page.locator('[data-lp-pattern]').all()) await root.locator('[data-lp-check]').click();
    await scan();
  });
}

test('key mode axe passes when missed and wrong marks are shown', async ({ page }) => {
  await open(page); await mount(page, englishKey); await chunk(page, 'overwhelmed').click(); await page.locator('[data-lp-check]').click();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()).violations).toEqual([]);
});

test('forced colours distinguishes marks, missed targets and visible keyboard focus', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Forced colours emulation checked in Chromium.');
  await page.emulateMedia({ forcedColors: 'active' }); await open(page);
  await chunk(page, 'withdraw').click();
  expect(await chunk(page, 'withdraw').evaluate(el => getComputedStyle(el).textDecorationLine)).toContain('underline');
  expect(await chunk(page, 'withdraw').evaluate(el => getComputedStyle(el).borderStyle)).toBe('solid');
  expect(await chunk(page, 'withdraw').evaluate(el => getComputedStyle(el).borderWidth)).toBe('1px');
  await chunk(page, 'withdraw').focus();
  expect(await chunk(page, 'withdraw').evaluate(el => getComputedStyle(el).outlineWidth)).toBe('3px');
  await page.locator('[data-lp-check]').click();
  expect(await chunk(page, 'withdraw').evaluate(el => getComputedStyle(el).textDecorationLine)).toBe('none');
  await expect(feedback(page, 'withdraw').locator('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(await chunk(page, 'ignored').evaluate(el => getComputedStyle(el).textDecorationStyle)).toBe('dashed');
  await expect(feedback(page, 'ignored')).toHaveText('Correct answer');
  await page.locator('[data-lp-restart]').focus();
  expect(await page.locator('[data-lp-restart]').evaluate(el => getComputedStyle(el).outlineWidth)).toBe('3px');
  await page.locator('[data-lp-restart]').click(); await chunk(page, 'ignored').click(); await page.locator('[data-lp-check]').click();
  expect(await chunk(page, 'ignored').evaluate(el => getComputedStyle(el).textDecorationStyle)).toBe('solid');
  await expect(feedback(page, 'ignored')).toHaveText('Correct');
});
