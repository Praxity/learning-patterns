import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { recorded } from '../lib/record.js';

const load = async path => JSON.parse(await readFile(new URL(`../patterns/${path}`, import.meta.url), 'utf8'));

async function host(name, saved) {
  const content = await load(`${name}/examples/en.json`);
  const { validateState } = await import(`../patterns/${name}/logic.js`);
  const { events } = await import(`../patterns/${name}/record.js`);
  const seen = [];
  const state = recorded({ read: () => saved, write: value => { saved = value; } }, { content, validateState, events, record: event => seen.push(event) });
  return { state, seen };
}

test('hint ladder: a right answer after hints says how many were open', async () => {
  const { state, seen } = await host('hint-ladder', null);
  state.write({ tries: [], opened: 1, followUp: null });
  state.write({ tries: ['monday'], opened: 1, followUp: null });
  state.write({ tries: ['monday'], opened: 2, followUp: null });
  state.write({ tries: ['monday', 'wednesday'], opened: 2, followUp: null });
  state.write({ tries: ['monday', 'wednesday'], opened: 2, followUp: 'tuesday' });
  state.write({ tries: [], opened: 0, followUp: null });
  assert.deepEqual(seen, [
    { type: 'answered', item: 'first', response: 'monday', correct: false, try: 1, help: 1 },
    { type: 'answered', item: 'first', response: 'wednesday', correct: true, try: 2, help: 2 },
    { type: 'answered', item: 'second', response: 'tuesday', correct: true, try: 1, help: 0 }
  ]);
});

test('hint ladder: the last wrong option ends the question and is still wrong', async () => {
  const { state, seen } = await host('hint-ladder', { tries: ['monday', 'tuesday'], opened: 0, followUp: null });
  state.read();
  state.write({ tries: ['monday', 'tuesday', 'thursday'], opened: 0, followUp: null });
  assert.deepEqual(seen, [{ type: 'answered', item: 'first', response: 'thursday', correct: false, try: 3, help: 0 }]);
});

test('hint ladder: opening the worked answer is not an answer', async () => {
  const { state, seen } = await host('hint-ladder', { tries: ['monday'], opened: 2, followUp: null });
  state.read();
  state.write({ tries: ['monday'], opened: 3, followUp: null });
  assert.deepEqual(seen, []);
});

test('estimate magnitude: records at the check, not while a range moves', async () => {
  const { state, seen } = await host('estimate-magnitude', null);
  state.write({ ranges: [0, 4, 4], touched: [true, false, false], shown: false });
  state.write({ ranges: [0, 3, 4], touched: [true, true, true], shown: false });
  assert.deepEqual(seen, []);
  state.write({ ranges: [0, 3, 4], touched: [true, true, true], shown: true });
  assert.deepEqual(seen, [
    { type: 'answered', item: 'question-1', response: '1-10', correct: true, try: 1, help: 0 },
    { type: 'answered', item: 'question-2', response: '50-500', correct: true, try: 1, help: 0 },
    { type: 'answered', item: 'question-3', response: '100-1000', correct: false, try: 1, help: 0 }
  ]);
});

test('a restored activity does not report its old answers again', async () => {
  const done = { ranges: [0, 3, 4], touched: [true, true, true], shown: true };
  const { state, seen } = await host('estimate-magnitude', done);
  assert.deepEqual(state.read(), done);
  state.write(done);
  assert.deepEqual(seen, []);
});

test('without a host adapter, a pattern mounted again reports its first answer again', async () => {
  const content = await load('hint-ladder/examples/en.json');
  const { validateState } = await import('../patterns/hint-ladder/logic.js');
  const { events } = await import('../patterns/hint-ladder/record.js');
  const seen = [];
  const state = recorded(undefined, { content, validateState, events, record: event => seen.push(event.response) });
  for (const option of ['monday', 'tuesday']) {
    state.read();
    state.write({ tries: [option], opened: 0, followUp: null });
  }
  assert.deepEqual(seen, ['monday', 'tuesday']);
});

test('an answer is reported even when saving fails', async () => {
  const seen = [];
  const state = recorded({ read: () => null, write: () => { throw new Error('full'); } }, { content: null, validateState: () => null, events: () => ['answer'], record: event => seen.push(event) });
  assert.throws(() => state.write({}), /full/);
  assert.deepEqual(seen, ['answer']);
});
