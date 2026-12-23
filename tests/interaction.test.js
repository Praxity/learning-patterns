import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, described, EVENTS, KEYS } from '../scripts/describe.mjs';
import { recorded } from '../lib/record.js';
import { PATHS } from './browser/interaction-paths.js';

const load = async path => JSON.parse(await readFile(new URL(`../patterns/${path}`, import.meta.url), 'utf8'));

async function host(name, saved) {
  const content = await load(`${name}/examples/en.json`);
  const { validateState } = await import(`../patterns/${name}/logic.js`);
  const { events } = await import(`../patterns/${name}/record.js`);
  const seen = [];
  const state = recorded({ read: () => saved, write: value => { saved = value; } }, { content, validateState, events, record: event => seen.push(event) });
  return { state, seen };
}

test('every description names real states, strings and events, and its samples restore', async () => {
  const names = await described();
  assert.ok(names.length >= 2);
  for (const name of names) {
    const { start, states } = await load(`${name}/interaction.json`);
    const { validateState } = await import(`../patterns/${name}/logic.js`);
    const reached = new Set([start]);
    for (const [id, { sample, actions }] of Object.entries(states)) {
      for (const lang of ['en', 'fr']) assert.deepEqual(validateState(await load(`${name}/examples/${lang}.json`), sample), sample, `${name} ${id} ${lang}`);
      for (const { control, outcomes } of Object.values(actions)) {
        assert.ok(control.role in KEYS, control.role);
        for (const { to, records = [] } of outcomes) {
          reached.add(to);
          for (const { type } of records) assert.ok(type in EVENTS, type);
        }
      }
    }
    assert.deepEqual([...reached].sort(), Object.keys(states).sort(), name);
    for (const lang of ['en', 'fr']) assert.equal((await describe(name, lang)).lang, lang);
  }
});

test('the browser path of every described pattern follows its states and reaches every outcome', async () => {
  for (const name of await described()) {
    const { start, states } = await load(`${name}/interaction.json`);
    const unseen = new Set(Object.entries(states).flatMap(([id, { actions }]) => Object.entries(actions).flatMap(([action, { outcomes }]) => outcomes.map(({ when }) => `${id}, ${action}: ${when}`))));
    let state = start;
    for (const [action, when] of PATHS[name]) {
      const outcome = states[state].actions[action]?.outcomes.find(one => one.when === when);
      assert.ok(outcome, `${name}: "${action}" in "${state}" when ${when}`);
      unseen.delete(`${state}, ${action}: ${when}`);
      state = outcome.to;
    }
    assert.deepEqual([...unseen], [], name);
  }
});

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

test('hint ladder: opening the worked answer is not an answer', async () => {
  const { state, seen } = await host('hint-ladder', { tries: ['friday'], opened: 2, followUp: null });
  state.write({ tries: ['monday'], opened: 2, followUp: null });
  seen.length = 0;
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
  assert.deepEqual(seen, []);
});

test('an answer is reported even when saving fails', async () => {
  const seen = [];
  const state = recorded({ read: () => null, write: () => { throw new Error('full'); } }, { content: null, validateState: () => null, events: () => ['answer'], record: event => seen.push(event) });
  assert.throws(() => state.write({}), /full/);
  assert.deepEqual(seen, ['answer']);
});
