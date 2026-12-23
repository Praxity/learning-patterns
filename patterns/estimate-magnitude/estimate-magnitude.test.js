import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { bandsFor, scaleFor, positionOf, score, validateContent, validateState } from './logic.js';
import { format, numberText, render, renderPrint } from './render.js';
import { strings } from './strings.js';

const content = JSON.parse(await readFile(new URL('./examples/en.json', import.meta.url)));
const french = JSON.parse(await readFile(new URL('./examples/fr.json', import.meta.url)));
const clone = () => structuredClone(content);

test('integer logarithmic stops reach ten times the largest answer, with fixed tenfold bands', () => {
  const { stops, bands, start } = scaleFor(content);
  assert.deepEqual(stops, [1, 5, 10, 50, 100, 500, 1000, 5000, 10000, 50000, 100000, 500000]);
  assert.ok(stops.every(Number.isInteger));
  assert.equal(start, 4);
  for (const [low, high] of bands) assert.equal(high / low, 10);
  assert.ok(stops.at(-1) >= 10 * Math.max(...content.questions.map(q => q.answer)));
  assert.equal(positionOf(1, stops), 0);
  assert.equal(positionOf(stops.at(-1), stops), 100);
  const widths = bands.map(([low, high]) => positionOf(high, stops) - positionOf(low, stops));
  assert.ok(widths.every(width => Math.abs(width - widths[0]) < 1e-10));
});

test('configured ratios give whole, equal-width bands and inclusive scoring', () => {
  assert.deepEqual(bandsFor([1, 5, 10, 50, 100, 500], 100), [[1, 100], [5, 500]]);
  for (const ratio of [10, 100, 1000]) {
    const value = { ...clone(), ratio };
    value.questions.forEach(q => { q.answer = 1e12; });
    const { stops, bands } = scaleFor(value);
    assert.ok(stops.at(-1) >= ratio * 1e12);
    assert.ok(stops.every(Number.isSafeInteger));
    for (const [low, high] of bands) assert.equal(high / low, ratio);
    const widths = bands.map(([low, high]) => positionOf(high, stops) - positionOf(low, stops));
    assert.ok(widths.every(width => Math.abs(width - widths[0]) < 1e-10));
  }
  const value = { ...clone(), ratio: 100 };
  value.questions.forEach((q, i) => { q.answer = [1, 100, 101][i]; });
  assert.equal(score(value, [0, 0, 0]).count, 2);
  for (const ratio of [1, 2, 5, 50, 500, 10000, null, '100', NaN, Infinity]) {
    assert.throws(() => validateContent({ ...content, ratio }), /ratio/);
    assert.throws(() => bandsFor([1, 5, 10, 50, 100, 500], ratio), /ratio/);
  }
});

test('scoring includes both boundaries and distinguishes misses above and below', () => {
  const value = clone();
  value.questions.forEach((q, i) => { q.answer = [1, 10, 11][i]; });
  assert.deepEqual(score(value, [0, 0, 0]), {
    count: 2, total: 3, items: [
      { low: 1, high: 10, answer: 1, relation: 'inside' },
      { low: 1, high: 10, answer: 10, relation: 'inside' },
      { low: 1, high: 10, answer: 11, relation: 'above' }
    ]
  });
  assert.equal(score(value, [1, 0, 0]).items[0].relation, 'below');
  for (const picks of [[], [0, 0], [0, 0, 0, 0], [-1, 0, 0], [0.5, 0, 0], [999, 0, 0], ['0', 0, 0], Array(3), null]) {
    assert.throws(() => score(value, picks), /ranges/);
  }
});

test('content validation names every invalid field and accepts three to five questions', () => {
  assert.doesNotThrow(() => validateContent(content));
  assert.doesNotThrow(() => validateContent(french));
  const five = clone(); five.questions.push(...structuredClone(five.questions.slice(0, 2)));
  assert.doesNotThrow(() => validateContent(five));
  for (const invalid of [null, [], 4]) assert.throws(() => validateContent(invalid), /content/);
  for (const field of ['title', 'context']) {
    for (const bad of ['', '   ', null, 7, undefined]) {
      const value = clone(); value[field] = bad;
      assert.throws(() => validateContent(value), new RegExp(field));
    }
  }
  for (const bad of [null, {}, [], Array(3), content.questions.slice(0, 2), Array(6).fill(content.questions[0])]) {
    const value = clone(); value.questions = bad;
    assert.throws(() => validateContent(value), /questions/);
  }
  for (const bad of [null, [], 'question']) {
    const value = clone(); value.questions[0] = bad;
    assert.throws(() => validateContent(value), /questions\[0\]/);
  }
  for (const field of ['question', 'unit', 'source']) {
    for (const bad of ['', ' ', null, 7, undefined]) {
      const value = clone(); value.questions[0][field] = bad;
      assert.throws(() => validateContent(value), new RegExp(field));
    }
  }
  for (const answer of [0, -1, 0.5, NaN, Infinity, 1e12 + 1, 1e307, '4', null, undefined]) {
    const value = clone(); value.questions[0].answer = answer;
    assert.throws(() => validateContent(value), /questions\[0\].answer/);
  }
  for (const answer of [1, 1.5, 1e12]) {
    const value = clone(); value.questions[0].answer = answer;
    assert.doesNotThrow(() => validateContent(value));
    assert.ok(scaleFor(value).stops.every(Number.isFinite));
  }
  for (const path of ['root', 'question']) {
    const value = clone(); (path === 'root' ? value : value.questions[0]).extra = true;
    assert.throws(() => validateContent(value), /extra/);
  }
});

test('render escapes authored and interface text, prefixes ids and supplies complete no-JS answers', () => {
  const hostile = '<script>"x" & \'y\'</script>';
  const value = clone(); value.title = value.context = hostile;
  value.questions.forEach(q => { q.question = q.unit = q.source = hostile; });
  const ui = Object.fromEntries(Object.keys(strings.en).map(key => [key, hostile]));
  const escaped = render(value, ui, { id: 'first"', lang: 'en"' });
  assert.ok(!escaped.includes('<script>'));
  assert.ok(escaped.includes('&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;'));
  assert.ok(escaped.includes('lang="en&quot;"'));
  const a = render(content, strings.en, { id: 'a', lang: 'en' });
  const b = render(content, strings.en, { id: 'b', lang: 'en' });
  const ids = [...(a + b).matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
  assert.ok(ids.every(id => id.startsWith('a-') || id.startsWith('b-')));
  assert.match(a, /<p[^>]*role="status"[^>]*><\/p>/);
  assert.equal((a.match(/role="status"/g) || []).length, 1);
  assert.match(a, /<div data-lp-interaction>/);
  assert.match(a, /data-lp-instructions hidden/);
  assert.equal((a.match(/class="lp-estimate-magnitude-scale" hidden/g) || []).length, 3);
  assert.match(a, /data-lp-check hidden/);
  assert.match(a, /data-lp-fallback>/);
  const fallback = a.slice(a.indexOf('<details'), a.indexOf('</details>'));
  for (const q of content.questions) {
    assert.ok(fallback.includes(q.question));
    assert.ok(fallback.includes(q.source));
    assert.ok(fallback.includes(q.answer.toLocaleString('en')));
  }
});

test('French render and strings use identical keys and placeholders', () => {
  assert.deepEqual(Object.keys(strings.en), Object.keys(strings.fr));
  for (const key of Object.keys(strings.en)) assert.deepEqual(strings.en[key].match(/\{\w+\}/g), strings.fr[key].match(/\{\w+\}/g));
  const output = render(french, strings.fr, { id: 'fr', lang: 'fr' });
  assert.ok(output.includes('lang="fr"'));
  assert.ok(output.includes('Estimez les chiffres de votre bureau'));
  assert.ok(output.includes('26\u202f000') || output.includes('26\u00a0000'));
  assert.ok(output.includes('100 à 1\u00a0000') || output.includes('100 à 1\u202f000'));
});

test('render anchors range labels at the band midpoint', () => {
  const value = { ...clone(), ratio: 1000 };
  value.questions.forEach(question => { question.answer = 1e12; });
  const output = render(value, strings.en, { id: 'centre', lang: 'en' });
  const labels = [...output.matchAll(/data-lp-value style="([^"]+)"/g)];
  assert.equal(labels.length, 3);
  for (const [, style] of labels) assert.equal(style, '--lp-estimate-magnitude-at:50;text-align:start');
});

test('render labels powers of ten in each language and hides the axis from screen readers', () => {
  for (const [lang, expected] of [
    ['en', ['1', '10', '100', '1K', '10K', '100K']],
    ['fr', ['1', '10', '100', '1\u00a0k', '10\u00a0k', '100\u00a0k']]
  ]) {
    const output = render(content, strings[lang], { id: 'axis', lang });
    const labels = [...output.matchAll(/class="lp-estimate-magnitude-axis-label" aria-hidden="true" style="[^"]+">(.*?)<\/span>/g)];
    assert.deepEqual(labels.map(match => match[1]), [...expected, ...expected, ...expected]);
    assert.equal((output.match(/lp-estimate-magnitude-tick-major/g) || []).length, 18);
  }
});

test('longer scales label thousands, millions, billions and trillions using the number locale', () => {
  for (const lang of ['en', 'fr', 'fr-CA']) {
    for (const [answer, expected] of [
      [1e3, lang === 'en' ? ['1', '1K', '1M'] : ['1', '1\u00a0k', '1\u00a0M']],
      [1e8, lang === 'en' ? ['1', '1K', '1M', '1B'] : ['1', '1\u00a0k', '1\u00a0M', '1\u00a0G']],
      [1e12, lang === 'en' ? ['1', '1K', '1M', '1B', '1T'] : ['1', '1\u00a0k', '1\u00a0M', '1\u00a0G', '1\u00a0T']]
    ]) {
      const value = { ...clone(), ratio: 1000 };
      value.questions.forEach(question => { question.answer = answer; });
      const output = render(value, strings[lang === 'en' ? 'en' : 'fr'], { id: 'wide', lang });
      const labels = [...output.matchAll(/class="lp-estimate-magnitude-axis-label"[^>]*>([^<]+)<\/span>/g)];
      assert.deepEqual(labels.map(match => match[1]), [...expected, ...expected, ...expected]);
    }
  }
});

test('axis positioning centres labels through 90 percent and flushes the ends', () => {
  for (const [answer, expected] of [
    [1e9, [90, -50]],
    [5e8, [100, -100]],
    [1e8, [100, -100]]
  ]) {
    const value = clone();
    value.questions.forEach(question => { question.answer = answer; });
    const output = render(value, strings.en, { id: 'position', lang: 'en' });
    const styles = [...output.matchAll(/class="lp-estimate-magnitude-axis-label"[^>]*style="([^"]+)"/g)].map(match => match[1]);
    assert.equal(styles.length, 12);
    assert.deepEqual([styles[0], styles[4], styles[8]], ['left:0%;translate:0% 0', 'left:0%;translate:0% 0', 'left:0%;translate:0% 0']);
    for (const style of [styles[3], styles[7], styles[11]]) {
      const [, left, shift] = style.match(/left:([\d.]+)%;translate:(-?\d+)% 0/);
      assert.ok(Math.abs(Number(left) - expected[0]) < 1e-10);
      assert.equal(Number(shift), expected[1]);
    }
  }
});

test('formatting replaces placeholders once and localizes numbers and ratios', () => {
  assert.equal(format('{value} {x}', { value: '{x}', x: 'answer' }), '{x} answer');
  assert.equal(numberText(1.5, 'fr'), '1,5');
  const expected = {
    en: {
      10: 'Slide each range to where you think the answer is. The top of a range is always ten times the bottom.',
      100: 'Slide each range to where you think the answer is. The top of a range is always 100 times the bottom.',
      1000: 'Slide each range to where you think the answer is. The top of a range is always 1,000 times the bottom.'
    },
    fr: {
      10: 'Faites glisser chaque plage là où se trouve la réponse, selon vous. Le haut d’une plage vaut toujours dix fois le bas.',
      100: 'Faites glisser chaque plage là où se trouve la réponse, selon vous. Le haut d’une plage vaut toujours 100 fois le bas.',
      1000: 'Faites glisser chaque plage là où se trouve la réponse, selon vous. Le haut d’une plage vaut toujours 1\u00a0000 fois le bas.'
    }
  };
  for (const lang of ['en', 'fr']) {
    for (const ratio of [undefined, 10, 100, 1000]) {
      const value = { ...clone(), ratio };
      const output = render(value, strings[lang], { id: lang, lang });
      const instructions = output.match(/data-lp-instructions hidden>([^<]+)</)[1];
      assert.equal(instructions.replaceAll('\u202f', '\u00a0'), expected[lang][ratio ?? 10]);
      assert.ok(!output.includes('{ratio}'));
    }
  }
});

test('saved ranges are copied; invalid, incomplete checked and out-of-scale states are ignored', () => {
  const good = { ranges: [0, 3, 8], touched: [true, true, true], shown: true };
  assert.deepEqual(validateState(content, good), good);
  assert.notEqual(validateState(content, good).ranges, good.ranges);
  assert.notEqual(validateState(content, good).touched, good.touched);
  const partial = { ranges: [4, 4, 4], touched: [true, false, false], shown: false };
  assert.deepEqual(validateState(content, partial), partial);
  assert.equal(validateState(content, { ...partial, ranges: [4, 7, 4] }), null);
  for (const value of [null, [], {}, { ...good, ranges: [0] }, { ...good, touched: [] }, { ...good, ranges: Array(3) }, { ...good, touched: Array(3) }, { ...good, ranges: [0, 3, 999] }, { ...good, ranges: [0, 0.2, 8] }, { ...good, ranges: ['0', 3, 8] }, { ...good, touched: [true, 1, true] }, { ...good, touched: [true, false, true] }, { ...good, shown: 'yes' }]) {
    assert.equal(validateState(content, value), null);
  }
});

test('each band slider has its own short name, so screen readers do not repeat the question legend', () => {
  for (const [lang, name] of [['en', 'Range for question'], ['fr', 'Plage de la question']]) {
    const output = render(lang === 'en' ? content : french, strings[lang], { id: 'n', lang });
    const sliders = output.match(/<button[^>]*role="slider"[^>]*>/g);
    assert.equal(sliders.length, content.questions.length);
    for (const [index, slider] of sliders.entries()) {
      assert.ok(slider.includes(`aria-label="${name} ${index + 1}"`));
      assert.ok(!slider.includes('aria-labelledby'));
    }
  }
});

const sha256 = text => createHash('sha256').update(text).digest('hex');

test('default render keeps its exact English and French markup', () => {
  const defaults = {
    en: [content, '31dcc41d8bc23280d75649177c9b3cc954a5a5af91841f75c03e8a43e905002c'],
    fr: [french, 'ba7b7bcab47dd3be18ac3ca480686a44447459e2bd386dfda0270732a91e5791']
  };
  for (const [lang, [value, hash]] of Object.entries(defaults)) {
    assert.equal(sha256(render(value, strings[lang], { id: 'base', lang })), hash);
    assert.equal(sha256(render(value, strings[lang], { id: 'base', lang, headingLevel: 2 })), hash);
  }
});

test('headingLevel sets the title heading from h2 to h6 and changes nothing else', () => {
  const base = render(content, strings.en, { id: 'h', lang: 'en' });
  for (const level of [2, 3, 4, 5, 6]) {
    const output = render(content, strings.en, { id: 'h', lang: 'en', headingLevel: level });
    assert.deepEqual([...output.matchAll(/<(h\d)\b/g)].map(match => match[1]), [`h${level}`]);
    assert.ok(output.includes(`<h${level} class="lp-heading">${content.title.replace("'", '&#39;')}</h${level}>`));
    assert.equal(output.replace(new RegExp(`h${level}( |>)`, 'g'), 'h2$1'), base);
  }
});

test('render refuses a headingLevel that is not an integer from 2 to 6', () => {
  for (const headingLevel of [0, 1, 7, 2.5, '3', null, NaN, Infinity, true]) {
    assert.throws(() => render(content, strings.en, { id: 'h', lang: 'en', headingLevel }), /headingLevel/);
  }
});

test('renderPrint gives the title, context, numbered questions and labelled answers with sources', () => {
  const output = renderPrint(content, strings.en, { lang: 'en' });
  const order = [content.title.replace("'", '&#39;'), content.context, ...content.questions.map(q => q.question), strings.en.answers, ...content.questions.flatMap(q => [`${q.answer.toLocaleString('en')} ${q.unit}`, `${strings.en.source} ${q.source}`])];
  let at = -1;
  for (const text of order) {
    const next = output.indexOf(text, at + 1);
    assert.ok(next > at, text);
    at = next;
  }
  assert.match(output, /^<section class="lp lp-estimate-magnitude" lang="en">/);
  assert.match(output, /<h2 class="lp-heading">/);
  assert.match(output, /<h3 class="lp-run-in">Answers<\/h3>/);
  assert.ok(output.includes('<p>26,000 cups</p>'));
  assert.equal((output.match(/<ol\b/g) || []).length, 2);
  const lists = [...output.matchAll(/<ol\b[^>]*>([\s\S]*?)<\/ol>/g)].map(match => (match[1].match(/<li\b/g) || []).length);
  assert.deepEqual(lists, [3, 3]);
});

test('renderPrint has no ids, enhancement hooks, controls, disclosures, hidden content or live status', () => {
  for (const [lang, value] of [['en', content], ['fr', french]]) {
    const output = renderPrint(value, strings[lang], { lang });
    for (const forbidden of [/\bid=/, /data-lp-/, /<(button|input|select|textarea|details|summary|fieldset|form)\b/, /\bhidden\b/, /role=/, /aria-/, /tabindex/, /<script/, /\bstyle=/]) {
      assert.doesNotMatch(output, forbidden);
    }
    for (const key of ['check', 'tryAgain', 'instructions', 'cleared', 'missing', 'empty']) assert.ok(!output.includes(strings[lang][key]), key);
  }
});

test('renderPrint refuses a headingLevel that is not an integer from 2 to 6', () => {
  for (const headingLevel of [0, 1, 7, 2.5, '3', null, NaN, Infinity, true]) {
    assert.throws(() => renderPrint(content, strings.en, { lang: 'en', headingLevel }), /headingLevel/);
  }
});

test('renderPrint headings follow headingLevel, and Answers stays at most h6', () => {
  for (const [level, answers] of [[2, 3], [3, 4], [4, 5], [5, 6], [6, 6]]) {
    const output = renderPrint(content, strings.en, { lang: 'en', headingLevel: level });
    assert.deepEqual([...output.matchAll(/<(h\d) class="([^"]+)"/g)].map(match => `${match[1]} ${match[2]}`), [`h${level} lp-heading`, `h${answers} lp-run-in`]);
  }
});

test('renderPrint localizes French numbers, units, spacing and labels', () => {
  const output = renderPrint(french, strings.fr, { lang: 'fr' });
  assert.match(output, /^<section class="lp lp-estimate-magnitude" lang="fr">/);
  assert.ok(output.includes('<h3 class="lp-run-in">Réponses</h3>'));
  assert.match(output, /26[  ]000 /);
  assert.ok(output.includes('Source :'));
  const value = clone(); value.questions[0].answer = 1.5;
  assert.ok(renderPrint(value, strings.fr, { lang: 'fr-CA' }).includes('<p>1,5 '));
});

test('renderPrint escapes authored text, strings and lang, and validates content', () => {
  const hostile = '<script>"x" & \'y\'</script>';
  const value = clone(); value.title = value.context = hostile;
  value.questions.forEach(q => { q.question = q.unit = q.source = hostile; });
  const ui = Object.fromEntries(Object.keys(strings.en).map(key => [key, hostile]));
  const output = renderPrint(value, ui, { lang: 'en"' });
  assert.ok(!output.includes('<script>'));
  assert.ok(output.includes('&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;'));
  assert.ok(output.includes('lang="en&quot;"'));
  const bad = clone(); bad.questions[1].source = ' ';
  assert.throws(() => renderPrint(bad, strings.en, { lang: 'en' }), /questions\[1\]\.source/);
});

test('renderPrint lists every question for three and five questions, and two copies share no ids', () => {
  const five = clone(); five.questions.push(...structuredClone(five.questions.slice(0, 2)));
  five.questions[3].question = 'Fourth question?';
  five.questions[4].question = 'Fifth question?';
  for (const value of [content, five]) {
    const output = renderPrint(value, strings.en, { lang: 'en' });
    const lists = [...output.matchAll(/<ol\b[^>]*>([\s\S]*?)<\/ol>/g)].map(match => (match[1].match(/<li\b/g) || []).length);
    assert.deepEqual(lists, [value.questions.length, value.questions.length]);
    for (const q of value.questions) assert.ok(output.includes(q.question.replace("'", '&#39;')));
  }
  const pair = render(content, strings.en, { id: 'a', lang: 'en' }) + renderPrint(content, strings.en, { lang: 'en' }) + renderPrint(content, strings.en, { lang: 'en' });
  const ids = [...pair.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, new Set(ids).size);
});

test('an optional reason sits between each answer and its source, and older content without one still renders', () => {
  const value = clone();
  value.questions.forEach((q, i) => { q.explanation = `Reason ${i}`; });
  const fallback = render(value, strings.en, { id: 'reason', lang: 'en' }).match(/<details[\s\S]*?<\/details>/)[0];
  value.questions.forEach((q, i) => {
    assert.ok(fallback.indexOf(`Reason ${i}`) > 0 && fallback.indexOf(`Reason ${i}`) < fallback.indexOf(q.source));
  });
  assert.match(renderPrint(value, strings.en, { lang: 'en' }), /Reason 2/);
  value.questions[0].explanation = '<b>';
  assert.match(render(value, strings.en, { id: 'reason', lang: 'en' }), /<p>&lt;b&gt;<\/p>/);
  for (const bad of ['', ' ', null, 3]) {
    value.questions[1].explanation = bad;
    assert.throws(() => validateContent(value), /questions\[1\]\.explanation/);
  }
  value.questions.forEach(q => { delete q.explanation; });
  assert.doesNotMatch(render(value, strings.en, { id: 'reason', lang: 'en' }), /undefined/);
});
