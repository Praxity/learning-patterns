import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as html from './html.js';

test('French typography preserves URL-like tokens, email, inline code and entities', () => {
  const cases = [
    ['www.example.test/search?q=1', 'www.example.test/search?q=1'],
    ['example.test/search?q=1;next=2', 'example.test/search?q=1;next=2'],
    ['example.test', 'example.test'],
    ['/search?q=1&next=2', '/search?q=1&next=2'],
    ['search?q=1', 'search?q=1'],
    ['../search?q=1', '../search?q=1'],
    ['ftp://example.test/search?q=1', 'ftp://example.test/search?q=1'],
    ['first+tag@example.test', 'first+tag@example.test'],
    ['`"yes!"` and ``value = `a?b:c` ``', '`"yes!"` and ``value = `a?b:c` ``'],
    ['&amp; &#160; &#x202F; &eacute;', '&amp; &#160; &#x202F; &eacute;']
  ];
  for (const [input, expected] of cases) assert.equal(html.frenchTypography(input, 'fr'), expected);
  assert.equal(html.frenchTypography('Voir www.example.test/search?q=1 : oui!', 'fr'), 'Voir www.example.test/search?q=1 : oui !');
});

test('French typography puts a no-break space before a closing guillemet after ?, ! or ;', () => {
  const format = html.frenchTypography;
  for (const mark of ['?', '!', ';']) {
    const narrow = ' ';
    assert.equal(format(`« Alors${mark} »`, 'fr'), `« Alors${narrow}${mark} »`);
    assert.equal(format(format(`« Alors ${mark} »`, 'fr'), 'fr'), `« Alors${narrow}${mark} »`);
  }
  assert.equal(format('« Oui ? »', 'en'), '« Oui ? »');
});

test('literal HTML text skips typography and still escapes markup', () => {
  assert.equal(html.escapeHtml('"yes!" <code> &amp;', 'fr', { literal: true }), '&quot;yes!&quot; &lt;code&gt; &amp;amp;');
});

test('French typography keeps punctuation, groups and currency together without doubling spaces', () => {
  assert.equal(typeof html.frenchTypography, 'function');
  const format = html.frenchTypography;
  assert.equal(format('Question : oui ; non ! pourquoi ? 1,5 % et 2 000 $', 'fr'), 'Question : oui ; non ! pourquoi ? 1,5 % et 2 000 $');
  assert.equal(format('Question : 2 000 $', 'fr'), 'Question : 2 000 $');
  assert.equal(format(format('2 000 $ !', 'fr'), 'fr'), format('2 000 $ !', 'fr'));
  assert.equal(format('Visit https://example.com at 17:00. Question?', 'en'), 'Visit https://example.com at 17:00. Question?');
});


for (const pattern of ['answer-with-confidence', 'change-one-detail', 'conversation', 'course-lookup', 'dont-know', 'explain-back', 'first-answer', 'highlight', 'hint-ladder', 'if-then-plan', 'journal', 'live-feedback', 'mark-colleague', 'misconception', 'mistake-recover', 'retrieval-sheet', 'review-prompts', 'self-check', 'sort-by-principle', 'test-out', 'which-is-better', 'write-distractors']) {
  test(`${pattern} renders French typography and leaves English prose alone`, async () => {
    const { readFile } = await import('node:fs/promises');
    const content = JSON.parse(await readFile(new URL(`../patterns/${pattern}/examples/fr.json`, import.meta.url)));
    const { render } = await import(`../patterns/${pattern}/render.js`);
    const { strings } = await import(`../patterns/${pattern}/strings.js`);
    const field = ['title', 'prompt', 'task', 'question', 'setup'].find(key => Object.hasOwn(content, key));
    content[field] = 'Question : pourquoi ? 2 000 $ et 1,5 % !';
    assert.ok(render(content, strings.fr, { id: 'french', lang: 'fr' }).includes('Question : pourquoi ? 2 000 $ et 1,5 % !'));
    assert.ok(render(content, strings.en, { id: 'english', lang: 'en' }).includes(content[field]));
  });
}


test('French typography preserves URL queries and clocks and handles repeated digit groups', () => {
  assert.equal(html.frenchTypography('HTTPS://example.test/path?query=1;next=2 at 17:00', 'fr'), 'HTTPS://example.test/path?query=1;next=2 at 17:00');
  assert.equal(html.frenchTypography('1 234 567 euros : 20 %', 'fr-CA'), '1 234 567 euros : 20 %');
});

test('French punctuation normalizes existing spaces to the required width', () => {
  assert.equal(html.frenchTypography('«mot»: 20% et 5$; oui! non?', 'fr-CA'), '« mot » : 20 % et 5 $ ; oui ! non ?');
  assert.equal(html.frenchTypography('« mot » : 20 % et 5 $ ; oui ! non ?', 'fr'), '« mot » : 20 % et 5 $ ; oui ! non ?');
  assert.equal(html.frenchTypography('5€, 3 £ et 2¥', 'fr'), '5 €, 3 £ et 2 ¥');
});

test('French dates write the first of a month as "1er" and leave other days and languages alone', () => {
  const text = (lang, options, date) => html.dateText(new Intl.DateTimeFormat(lang, { timeZone: 'UTC', ...options }), new Date(date));
  assert.equal(text('fr-CA', { dateStyle: 'long' }, '2030-01-01T12:00:00Z'), '1er janvier 2030');
  assert.equal(text('fr-CA', { dateStyle: 'long' }, '2030-01-21T12:00:00Z'), '21 janvier 2030');
  assert.equal(text('en-CA', { dateStyle: 'long' }, '2030-01-01T12:00:00Z'), 'January 1, 2030');
  assert.match(text('fr-CA', { dateStyle: 'medium', timeStyle: 'short' }, '2030-01-01T01:00:00Z'), /^1er janv\. 2030, 01\sh\s00$/u);
});
