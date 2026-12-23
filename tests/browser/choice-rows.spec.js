import { test, expect } from '@playwright/test';

const ROWS = [
  { kind: 'answer letter', name: 'dont-know', size: 26 },
  { kind: 'tick box', name: 'self-check', size: 22 },
  { kind: 'symbol box', name: 'which-is-better', size: 26 },
  { kind: 'numbered reply', name: 'conversation', size: 26 },
  { kind: 'answer letter beside a name and rule', name: 'sort-by-principle', size: 26 }
];

async function open(page, name, lang, percent) {
  await page.goto(`/${name}/${lang}.html`);
  await page.waitForFunction(() => window.lpReady);
  await page.addStyleTag({ content: `html { font-size: ${percent}% !important; }` });
  await page.evaluate(() => {
    for (const row of document.querySelectorAll('.lp-choice')) for (let node = row; node; node = node.parentElement) {
      node.removeAttribute('hidden');
      if (node.tagName === 'DETAILS') node.open = true;
    }
    return document.fonts.ready;
  });
}

const measure = rows => rows.filter(row => row.getClientRects().length).map(row => {
  const text = row.querySelector('.lp-sort-by-principle-name') ?? row.querySelector(':scope > span:not(.lp-choice-mark, .lp-choice-key)');
  const range = document.createRange();
  range.selectNodeContents(text);
  const [line] = range.getClientRects();
  const style = getComputedStyle(text);
  const context = document.createElement('canvas').getContext('2d');
  context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const font = context.measureText('Hx');
  const baseline = line.top + (line.height - font.fontBoundingBoxAscent - font.fontBoundingBoxDescent) / 2 + font.fontBoundingBoxAscent;
  const optical = baseline - (context.measureText('H').actualBoundingBoxAscent + context.measureText('x').actualBoundingBoxAscent) / 4;
  const drawn = row.querySelector(':scope > :is(.lp-choice-key, input[type="checkbox"])');
  const rowBox = row.getBoundingClientRect(), rowStyle = getComputedStyle(row), keyStyle = getComputedStyle(row, '::before');
  const box = drawn?.getBoundingClientRect() ?? {
    top: rowBox.top + parseFloat(rowStyle.borderTopWidth) + parseFloat(rowStyle.paddingTop) + parseFloat(keyStyle.marginTop),
    width: parseFloat(keyStyle.width), height: parseFloat(keyStyle.height)
  };
  return { offset: optical - (box.top + box.height / 2), below: line.top + line.height / 2 > box.top + box.height, width: box.width, height: box.height, spill: Math.max(row.scrollWidth - row.clientWidth, line.right - rowBox.right), unused: rowBox.right - parseFloat(rowStyle.borderRightWidth) - parseFloat(rowStyle.paddingRight) - text.getBoundingClientRect().right };
});

test('forced colours: the native radio stays on the first line of its option on a small phone at 200% text', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium');
  await page.emulateMedia({ forcedColors: 'active' });
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, 'dont-know', 'en', 200);
  const gaps = await page.locator('.lp-choice').evaluateAll(rows => rows.map(row => {
    const radio = row.querySelector('input').getBoundingClientRect(), range = document.createRange();
    range.selectNodeContents(row.querySelector(':scope > span'));
    const [line] = range.getClientRects();
    return Math.abs(line.top + line.height / 2 - radio.top - radio.height / 2);
  }));
  expect(gaps.length).toBeGreaterThan(0);
  expect(Math.max(...gaps)).toBeLessThanOrEqual(4);
});

test('on a small phone at 200% text, option text uses the space under the box and no word is cut', async ({ page }) => {
  const lines = () => page.locator('.lp-choice').evaluateAll(rows => rows.map(row => {
    const text = row.querySelector(':scope > span:not(.lp-choice-mark)');
    const range = document.createRange();
    range.selectNodeContents(text);
    return { text: text.textContent, lines: range.getClientRects().length, hyphens: getComputedStyle(text).hyphens };
  }));
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, 'hint-ladder', 'en', 100);
  expect(new Set((await lines()).map(({ hyphens }) => hyphens))).toEqual(new Set(['manual']));
  await open(page, 'hint-ladder', 'en', 200);
  expect(new Set((await lines()).map(({ hyphens }) => hyphens))).toEqual(new Set(['auto']));
  await page.setViewportSize({ width: 430, height: 800 });
  expect(new Set((await lines()).map(({ hyphens }) => hyphens))).toEqual(new Set(['auto']));
  await page.setViewportSize({ width: 320, height: 800 });
  await page.addStyleTag({ content: '.lp-choice { hyphens: manual !important; -webkit-hyphens: manual !important; }' });
  const shown = await lines();
  expect(shown.map(({ text }) => text)).toContain('Wednesday');
  expect(shown.filter(({ lines }) => lines !== 1)).toEqual([]);
});

for (const { kind, name, size } of ROWS) for (const lang of ['en', 'fr']) for (const [width, percent] of [[1280, 100], [320, 100], [320, 150], [320, 200]]) {
  test(`${kind}: centred on the first line and sized with the text at ${percent}% on ${width}px (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page, name, lang, percent);
    const rows = await page.locator('.lp-choice').evaluateAll(measure);
    expect(rows.some(({ below }) => !below)).toBe(true);
    for (const { offset, below, width: boxWidth, height, spill, unused } of rows) {
      expect(boxWidth).toBeCloseTo(size * percent / 100, 0);
      expect(height).toBeCloseTo(size * percent / 100, 0);
      expect(spill).toBeLessThanOrEqual(0);
      if (width === 320) expect(unused).toBeLessThanOrEqual(1);
      if (!(width === 320 && percent === 200 && below)) expect(Math.abs(offset), `text is ${offset.toFixed(2)}px below the centre of the box`).toBeLessThanOrEqual(1);
    }
  });
}
