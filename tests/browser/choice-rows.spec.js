import { test, expect } from '@playwright/test';

const ROWS = [
  { kind: 'answer letter', name: 'dont-know', size: 26 },
  { kind: 'tick box', name: 'self-check', size: 22 },
  { kind: 'symbol box', name: 'which-is-better', size: 26 }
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
  const text = row.querySelector(':scope > span:not(.lp-choice-mark, .lp-choice-key)');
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
  return { offset: optical - (box.top + box.height / 2), width: box.width, height: box.height, spill: Math.max(row.scrollWidth - row.clientWidth, line.right - rowBox.right) };
});

test('option text is hyphenated only where the card is narrow for its text', async ({ page }) => {
  const hyphens = () => page.locator('.lp-choice').first().evaluate(row => getComputedStyle(row).hyphens);
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, 'hint-ladder', 'en', 100);
  expect(await hyphens()).toBe('manual');
  await open(page, 'hint-ladder', 'en', 200);
  expect(await hyphens()).toBe('auto');
});

for (const { kind, name, size } of ROWS) for (const lang of ['en', 'fr']) for (const percent of [100, 150, 200]) {
  test(`${kind}: centred on the first line and sized with the text at ${percent}% (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await open(page, name, lang, percent);
    const rows = await page.locator('.lp-choice').evaluateAll(measure);
    expect(rows.length).toBeGreaterThan(0);
    for (const { offset, width, height, spill } of rows) {
      expect(Math.abs(offset), `text is ${offset.toFixed(2)}px below the centre of the box`).toBeLessThanOrEqual(1);
      expect(width).toBeCloseTo(size * percent / 100, 0);
      expect(height).toBeCloseTo(size * percent / 100, 0);
      expect(spill).toBeLessThanOrEqual(0);
    }
  });
}
