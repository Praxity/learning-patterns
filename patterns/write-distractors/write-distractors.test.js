import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateContent, validateOptions, validateState, coverage, coverageMessage, targetOf, optionKey } from './logic.js';
import { render, renderQuestionPreview } from './render.js';
import { strings } from './strings.js';
import * as logic from './logic.js';

const content = JSON.parse(await readFile(new URL('./examples/en.json', import.meta.url)));
const fr = JSON.parse(await readFile(new URL('./examples/fr.json', import.meta.url)));
const option = (text = 'Yes, keep working.', misconception = 'drains-energy', custom = '') => ({ text, misconception, custom });

test('initial answer uses a 2,000 UTF-16-unit limit after trimming', () => {
  assert.equal(logic.MAX_ANSWER, 2000);
  for (const text of ['x'.repeat(1999), 'x'.repeat(2000), '😀'.repeat(1000), ` \n${'x'.repeat(2000)}\t `]) {
    assert.deepEqual(logic.validateAnswer(text), { ok: true, text: text.trim() });
  }
  for (const text of ['x'.repeat(2001), '😀'.repeat(1000) + 'x', ` ${'x'.repeat(2001)} `]) {
    assert.deepEqual(logic.validateAnswer(text), { ok: false, error: 'longAnswer' });
  }
  for (const text of ['', ' \n\t ', null, 2000]) {
    assert.deepEqual(logic.validateAnswer(text), { ok: false, error: 'emptyAnswer' });
  }
});

test('oversized saved answers restore intact as drafts without completed checks', () => {
  for (const answer of ['x'.repeat(2001), '😀'.repeat(1000) + 'x']) {
    for (const [hadIt, shown] of [[null, false], [true, false], [false, true], [true, true]]) {
      const saved = { answer, hadIt, options: [option('A'), option('B')], shown };
      const copy = validateState(content, saved);
      assert.deepEqual(copy, { ...saved, hadIt: null, shown: false });
      assert.notEqual(copy.options, saved.options);
      assert.notEqual(copy.options[0], saved.options[0]);
      assert.equal(saved.hadIt, hadIt);
      assert.equal(saved.shown, shown);
    }
  }
  for (const answer of ['x'.repeat(1999), 'x'.repeat(2000), '😀'.repeat(1000), ` \n${'x'.repeat(2000)}\t `]) {
    const saved = { answer, hadIt: true, options: [option('A'), option('B')], shown: true };
    assert.deepEqual(validateState(content, saved), saved);
  }
});

test('answer limit errors have authored English and French copy without an HTML truncation limit', () => {
  assert.equal(strings.en.longAnswer, 'Your answer must be {max} characters or fewer.');
  assert.equal(strings.fr.longAnswer, 'Votre réponse doit contenir {max} caractères ou moins.');
  for (const lang of ['en', 'fr']) {
    const output = render(lang === 'en' ? content : fr, strings[lang], { id: 'limit', lang });
    const answer = output.match(/<textarea[^>]*data-lp-answer[^>]*>/)[0];
    assert.doesNotMatch(answer, /maxlength/);
  }
});

test('quiz keys reserve A for the answer and continue after Z', () => {
  assert.deepEqual([0, 1, 2, 25, 26, 27, 51, 52].map(optionKey), ['A', 'B', 'C', 'Z', 'AA', 'AB', 'AZ', 'BA']);
  for (const index of [-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, '1', null]) assert.throws(() => optionKey(index), /Invalid option index/);
});

function matches(value, rule, root = value) {
  if (rule.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    return rule.required.every(key => Object.hasOwn(value, key))
      && Object.keys(value).every(key => rule.additionalProperties !== false || Object.hasOwn(rule.properties, key))
      && Object.entries(rule.properties).every(([key, child]) => matches(value[key], child, root));
  }
  if (rule.type === 'array') return Array.isArray(value) && value.length >= rule.minItems
    && (!rule['x-uniqueBy'] || new Set(value.map(item => item?.[rule['x-uniqueBy']])).size === value.length)
    && value.every(item => matches(item, rule.items, root));
  if (rule.type === 'integer') return Number.isSafeInteger(value) && value >= rule.minimum && value <= rule.maximum;
  return typeof value === 'string' && value.length >= rule.minLength
    && (!rule.pattern || new RegExp(rule.pattern).test(value))
    && (!rule.not || value !== rule.not.const)
    && (!rule['x-reference'] || root.misconceptions.some(item => item.id === value));
}

test('example preserves the demo question, labels and author options with topic IDs', () => {
  assert.equal(content.question, 'How do short breaks affect a day of focused work?');
  assert.equal(content.rightAnswer, 'They give you time to recover, so you feel less tired.');
  assert.ok(content.authorOptions.every(item => item.text.split(' ')[0] === content.rightAnswer.split(' ')[0]));
  assert.ok(content.authorOptions.every(item => targetOf(content, item) !== item.text.replace(/\.$/, '')));
  assert.equal(content.count, 2);
  assert.deepEqual(content.misconceptions.map(item => item.id), ['no-recovery', 'drains-energy', 'wait-for-exhaustion']);
  assert.deepEqual(content.authorOptions.map(item => targetOf(content, item)), content.misconceptions.map(item => item.label));
});

test('validator and schema agree on valid content and planted violations', async () => {
  const schema = JSON.parse(await readFile(new URL('./content.schema.json', import.meta.url)));
  const fixtures = [[content, true], [fr, true], [{ ...content, count: 3, question: ' ' }, true]];
  const bad = (value, field) => fixtures.push([value, false, field]);
  for (const value of [null, [], {}]) bad(value, 'content');
  bad({ ...content, extra: 1 }, 'extra');
  for (const field of ['question', 'rightAnswer']) for (const value of ['', null, 2, undefined]) bad({ ...content, [field]: value }, field);
  for (const value of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, null, '2']) bad({ ...content, count: value }, 'count');
  for (const field of ['misconceptions', 'authorOptions']) {
    for (const value of [[], null, 'x']) bad({ ...content, [field]: value }, field);
    bad({ ...content, [field]: [null] }, `${field}[0]`);
    bad({ ...content, [field]: [{ ...content[field][0], extra: true }] }, 'extra');
    for (const key of Object.keys(content[field][0])) for (const value of ['', undefined, 7]) bad({ ...content, [field]: [{ ...content[field][0], [key]: value }] }, key);
  }
  for (const id of ['other', 'bad id']) bad({ ...content, misconceptions: [{ id, label: 'Label' }] }, 'id');
  bad({ ...content, misconceptions: [content.misconceptions[0], content.misconceptions[0]] }, 'id');
  bad({ ...content, authorOptions: [{ text: 'X', misconception: 'unknown' }] }, 'misconception');
  for (const [value, valid, field] of fixtures) {
    assert.equal(matches(value, schema), valid, `schema: ${field}`);
    if (valid) assert.doesNotThrow(() => validateContent(value));
    else assert.throws(() => validateContent(value), error => error.message.includes(field));
  }
});

test('submission returns field errors for blanks, unknown targets and missing custom text', () => {
  assert.deepEqual(validateOptions(content, [option(' ', ''), option('Wrong', 'other', ' ')]), { ok: false, errors: [
    { option: 0, field: 'text', code: 'empty' },
    { option: 0, field: 'misconception', code: 'choose' },
    { option: 1, field: 'custom', code: 'describe' }
  ] });
  assert.equal(validateOptions(content, [option('Wrong', 'unknown'), option('Different')]).errors[0].code, 'choose');
});

test('right answer, duplicates anywhere, and raw length limits are refused', () => {
  assert.equal(validateOptions(content, [option(`  ${content.rightAnswer.toUpperCase()} `), option('B')]).errors[0].code, 'right');
  const larger = { ...content, count: 3 };
  assert.deepEqual(validateOptions(larger, [option('A'), option('B'), option(' b  ')]).errors, [{ option: 2, field: 'text', code: 'duplicate' }]);
  assert.equal(validateOptions(content, [option('x'.repeat(301)), option('B')]).errors[0].code, 'longText');
  assert.equal(validateOptions(content, [option(' '.repeat(301) + 'A'), option('B')]).errors[0].code, 'longText');
  assert.equal(validateOptions(content, [option('A', 'other', 'x'.repeat(121)), option('B')]).errors[0].code, 'longCustom');
  assert.equal(validateOptions(content, [option('A', 'other', ' '.repeat(121) + 'X'), option('B')]).errors[0].code, 'longCustom');
  assert.equal(validateOptions(content, [option('x'.repeat(300), 'other', 'y'.repeat(120)), option('B')]).ok, true);
  for (const options of [null, [], [option()], [null, option()], [option(3), option()], [option('A', 4), option()], [{ text: 'A', misconception: 'no-recovery' }, option()], [option('A', 'no-recovery', null), option()]]) {
    assert.throws(() => validateOptions(content, options), /Invalid options/);
  }
});

test('clean options normalize spaces and omit irrelevant custom text by emptying it', () => {
  assert.deepEqual(validateOptions(content, [option('  A  B  ', 'no-recovery', 'ignored'), option('C', 'other', '  Focus  lost  ')]), {
    ok: true, options: [option('A B', 'no-recovery'), option('C', 'other', 'Focus lost')]
  });
});

test('coverage identifies targeted, missed, extra and matching targets without repeats', () => {
  const value = coverage(content, [option('A'), option('B', 'other', 'Breaks disrupt focus')]);
  assert.deepEqual(value.targeted, ['Taking a break drains your mental energy', 'Breaks disrupt focus']);
  assert.deepEqual(value.missed, [content.misconceptions[0].label, content.misconceptions[2].label]);
  assert.deepEqual(value.extra, ['Breaks disrupt focus']);
  assert.deepEqual(value.matches, [true, false]);
  assert.deepEqual(coverage(content, [option('A', 'other', ' TAKING a break drains your mental energy '), option('B')]).matches, [true, true]);
  assert.deepEqual(coverage(content, [option('A', 'other', ' New tag '), option('B', 'other', 'new TAG')]).extra, ['New tag']);
  const partial = { ...content, authorOptions: [content.authorOptions[0]] };
  assert.deepEqual(coverage(partial, [option('A'), option('B', 'wait-for-exhaustion')]).extra, [content.misconceptions[1].label, content.misconceptions[2].label]);
  assert.throws(() => targetOf(content, option('A', 'unknown')), /misconception/);
  assert.throws(() => coverage(content, [option('', '') , option()]), /Invalid options/);
});

test('coverageMessage returns counts and untargeted author labels without formatting strings', () => {
  assert.deepEqual(coverageMessage(content, [option('A'), option('B', 'other', 'Focus lost')]), {
    authorTargeted: 1, authorTotal: 3, ownExtra: 1,
    untargeted: [content.misconceptions[0].label, content.misconceptions[2].label]
  });
  assert.deepEqual(coverageMessage(content, [option('A', 'other', 'Focus lost'), option('B', 'other', 'focus  LOST')]), {
    authorTargeted: 0, authorTotal: 3, ownExtra: 1, untargeted: content.misconceptions.map(item => item.label)
  });
  assert.deepEqual(coverageMessage({ ...content, count: 3 }, content.authorOptions.map(item => option(item.text, item.misconception))), {
    authorTargeted: 3, authorTotal: 3, ownExtra: 0, untargeted: []
  });
  assert.equal(coverageMessage({ ...content, count: 3 }, [option('A', 'other', 'X'), option('B', 'other', 'Y'), option('C', 'other', 'Z')]).ownExtra, 3);
});

test('coverage counts unique normalized author targets rather than the whole taxonomy', () => {
  const partial = { ...content, authorOptions: [content.authorOptions[0], { text: 'Another busy answer', misconception: 'no-recovery' }] };
  assert.deepEqual(coverageMessage(partial, [option('A'), option('B', 'wait-for-exhaustion')]), {
    authorTargeted: 0, authorTotal: 1, ownExtra: 2, untargeted: [content.misconceptions[0].label]
  });
  assert.deepEqual(coverage(partial, [option('A'), option('B', 'wait-for-exhaustion')]).missed, [content.misconceptions[0].label]);
  const aliases = { ...partial, misconceptions: [...content.misconceptions, { id: 'alias', label: '  SHORT breaks do not help you RECOVER  ' }], authorOptions: [...partial.authorOptions, { text: 'Alias answer', misconception: 'alias' }] };
  assert.deepEqual(coverageMessage(aliases, [option('A', 'alias'), option('B', 'other', 'SHORT breaks do not help you recover')]), {
    authorTargeted: 1, authorTotal: 1, ownExtra: 0, untargeted: []
  });
});

test('state copies drafts, rejects bad shapes and requires a valid shown submission', () => {
  const draft = { answer: '', hadIt: null, options: [option('', ''), option('', 'other', '')], shown: false };
  assert.deepEqual(validateState(content, draft), draft);
  const saved = { answer: 'No, pauses help.', hadIt: false, options: [option('A'), option('B', 'other', 'Focus')], shown: true };
  const copy = validateState(content, saved);
  assert.deepEqual(copy, saved); assert.notEqual(copy.options, saved.options); assert.notEqual(copy.options[0], saved.options[0]);
  for (const value of [null, [], {}, { ...saved, shown: 'yes' }, { ...saved, options: [] }, { ...saved, options: [null, option()] }, { options: [option('A', 'unknown'), option()], shown: false }, { ...draft, shown: true }, { ...saved, extra: 1 }, { options: [{ ...option('A'), extra: 1 }, option('B')], shown: false }]) {
    assert.equal(validateState(content, value), null);
  }
});

test('legacy state preserves options but requires retrieval before showing a comparison', () => {
  for (const shown of [false, true]) {
    const options = [option('A'), option('B')];
    assert.deepEqual(validateState(content, { options, shown }), { answer: '', hadIt: null, options, shown: false });
  }
});

test('retrieval state accepts either unscored choice and rejects planted stage violations', () => {
  const saved = { answer: 'My answer', hadIt: true, options: [option('A'), option('B')], shown: true };
  assert.deepEqual(validateState(content, saved), saved);
  assert.deepEqual(validateState(content, { ...saved, hadIt: false }), { ...saved, hadIt: false });
  assert.deepEqual(validateState(content, { ...saved, hadIt: null, shown: false }), { ...saved, hadIt: null, shown: false });
  for (const bad of [{ answer: 3 }, { hadIt: 'yes' }, { answer: ' ' }, { hadIt: null }, { answer: undefined }, { hadIt: undefined }]) {
    assert.equal(validateState(content, { ...saved, ...bad }), null);
  }
});

test('render escapes text and attributes, prefixes IDs, supplies field associations and native fallback', () => {
  const hostile = '<script>alert("x")</script> & \'quoted\'';
  const value = { ...content, question: hostile, rightAnswer: hostile, misconceptions: [{ id: 'x', label: hostile }], authorOptions: [{ text: hostile, misconception: 'x' }] };
  const ui = Object.fromEntries(Object.keys(strings.en).map(key => [key, hostile]));
  const output = render(value, ui, { id: 'a"', lang: 'fr"' });
  assert.ok(!output.includes('<script>')); assert.ok(output.includes('&lt;script&gt;'));
  assert.ok(output.includes('lang="fr&quot;"'));
  const a = render(content, strings.en, { id: 'a', lang: 'en' });
  const b = render(content, strings.en, { id: 'b', lang: 'en' });
  const ids = [...(a + b).matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
  assert.equal(new Set(ids).size, ids.length); assert.ok(ids.every(id => id.startsWith('a-') || id.startsWith('b-')));
  for (const match of a.matchAll(/(?:for|aria-describedby)="([^"]+)"/g)) assert.ok(ids.includes(match[1]));
  assert.equal((a.match(/role="status"/g) || []).length, 1);
  assert.match(a, /role="status" aria-atomic="true"><\/p>/);
  assert.equal((a.match(/<fieldset/g) || []).length, 2);
  assert.doesNotMatch(a, /maxlength=/);
  assert.ok(a.includes('<details')); assert.ok(a.includes('data-lp-flow hidden'));
  assert.match(a, /data-lp-clear hidden/);
  assert.ok(!a.includes('data-lp-selected'));
  for (const item of content.authorOptions) assert.ok(a.includes(item.text.replaceAll("'", '&#39;')));
});

test('English and French keys and placeholders match', () => {
  assert.deepEqual(Object.keys(strings.en).sort(), Object.keys(strings.fr).sort());
  for (const key of Object.keys(strings.en)) assert.deepEqual(strings.en[key].match(/\{\w+\}/g), strings.fr[key].match(/\{\w+\}/g));
});

test('render uses the shared frame, text roles, sectioned fields and quiet Start over', () => {
  const output = render(content, strings.en, { id: 'design', lang: 'en' });
  assert.match(output, /class="lp lp-write-distractors"/);
  assert.match(output, /<h2 class="lp-scene-title">How do short breaks affect/);
  assert.match(output, /<p class="lp-run-in lp-met">Correct answer<\/p>/);
  assert.match(output, /data-lp-write-heading[^>]*>Write two wrong options\. Name the mistaken idea behind each\.<\/h3>/);
  assert.match(output, /<div class="lp-write-distractors-options" data-lp-options>\s*<fieldset/);
  assert.equal((output.match(/<fieldset class="lp-write-distractors-option"/g) || []).length, 2);
  assert.equal((output.match(/<legend class="lp-run-in"[^>]*>Wrong option/g) || []).length, 2);
  assert.equal((output.match(/class="lp-input"/g) || []).length, 6);
  assert.equal((output.match(/class="lp-error-text"/g) || []).length, 7);
  assert.match(output, /class="lp-section lp-reveal" data-lp-result hidden/);
  assert.match(output, /class="lp-button lp-button-quiet"[^>]*data-lp-clear hidden><svg[\s\S]*?<\/svg>Start over<\/button>/);
  assert.match(render(fr, strings.fr, { id: 'fr', lang: 'fr' }), /<\/svg>Recommencer<\/button>/);
});

test('render merges repeated instructions and names builders by their answer keys', () => {
  for (const [lang, authored, answer, legends] of [
    ['en', content, 'Your answer', ['Wrong option B', 'Wrong option C']],
    ['fr', fr, 'Votre réponse', ['Mauvaise réponse B', 'Mauvaise réponse C']]
  ]) {
    const output = render(authored, strings[lang], { id: 'copy', lang });
    assert.ok(!output.includes('lp-scene-label'));
    assert.match(output, new RegExp(`<label[^>]+for="copy-answer">${answer.replaceAll("'", '&#39;')}</label>`));
    assert.ok(!output.includes('data-lp-option-key'));
    assert.ok(!output.includes('Your wrong option') && !output.includes('Votre mauvaise réponse'));
    assert.deepEqual([...output.matchAll(/<legend[^>]*>([^<]+)<\/legend>/g)].map(match => match[1]), legends);
    for (const index of [0, 1]) assert.match(output, new RegExp(`aria-labelledby="copy-option-${index}-legend"`));
  }
});

test('render writes counts two to five in words in both languages and rejects higher counts', () => {
  for (const [lang, authored, headings] of [
    ['en', content, ['Write one wrong option. Name the mistaken idea behind it.', ...['two', 'three', 'four', 'five'].map(n => `Write ${n} wrong options. Name the mistaken idea behind each.`)]],
    ['fr', fr, ["Rédigez une mauvaise réponse. Nommez l’idée fausse derrière celle-ci.", ...['deux', 'trois', 'quatre', 'cinq'].map(n => `Rédigez ${n} mauvaises réponses. Nommez l’idée fausse derrière chacune.`)]]
  ]) {
    for (const [index, count] of [1, 2, 3, 4, 5].entries()) {
      const output = render({ ...authored, count }, strings[lang], { id: 'count', lang });
      assert.equal(output.match(/data-lp-write-heading[^>]*>([^<]+)</)[1], headings[index].replaceAll("'", '&#39;'));
      assert.equal((output.match(/<fieldset/g) || []).length, count);
    }
  }
});


test('counts above the five authored names are rejected', () => {
  for (const count of [6, 50, 2 ** 32, Number.MAX_SAFE_INTEGER]) assert.throws(() => validateContent({ ...content, count }), /count/);
});

test('option previews name the options and leave the question to the card title', () => {
  const preview = renderQuestionPreview(content, strings.en, content.authorOptions, { author: true });
  assert.match(preview, /<h3 class="lp-label">The author&#39;s options<\/h3>/);
  assert.equal(preview.includes(content.question), false);
  assert.ok(preview.includes(content.rightAnswer));
});

test('a learner option is never marked as correct, even when its idea matches the author\'s', () => {
  const markup = renderQuestionPreview(content, strings.en, [option('Wrong answer 1')], { matches: [true] });
  assert.equal(markup.split('data-lp-mark="correct"').length - 1, 1);
  assert.ok(markup.indexOf('data-lp-mark="correct"') < markup.indexOf('Wrong answer 1'));
  assert.match(markup, /<p class="lp-small">Same idea as the author: [^<]+<\/p>/);
  assert.doesNotMatch(renderQuestionPreview(content, strings.en, [option('Wrong answer 1')], { matches: [false] }), /Same idea/);
});
