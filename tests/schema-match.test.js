import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matches } from './schema-match.js';

test('the schema checker refuses a keyword it does not know, at any depth', () => {
  assert.throws(() => matches('text', { type: 'string', format: 'email' }), /Unknown schema keyword: format/);
  assert.throws(() => matches({ list: ['text'] }, { type: 'object', properties: { list: { type: 'array', items: { 'x-new': true } } } }), /Unknown schema keyword: x-new/);
});

test('text limits count characters, not UTF-16 units', () => {
  assert.equal(matches('😀😀', { type: 'string', maxLength: 2 }), true);
  assert.equal(matches('😀😀😀', { type: 'string', maxLength: 2 }), false);
});

test('excluded values and conditional requirements are enforced', () => {
  assert.equal(matches('other', { type: 'string', not: { const: 'other' } }), false);
  assert.equal(matches('mine', { type: 'string', not: { const: 'other' } }), true);
  const conditional = { type: 'object', if: { properties: { mode: { const: 'evidence' } } }, then: { required: ['question'] } };
  assert.equal(matches({ mode: 'evidence' }, conditional), false);
  assert.equal(matches({ mode: 'evidence', question: 'Which?' }, conditional), true);
  assert.equal(matches({ mode: 'key' }, conditional), true);
});
