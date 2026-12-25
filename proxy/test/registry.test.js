import assert from 'node:assert/strict';
import test from 'node:test';
import { buildRequest } from '../src/worker.js';
import { blocks } from '../src/registry.js';
import { MICHEL_REPLIES } from '../src/demos/03-branch.js';
import { perplexityRequest } from '../src/perplexity.js';
import { PERPLEXITY_MAX_INPUT_TOKENS } from '../src/limits.js';

const ids = ['02-live', '03-branch', '06-misconceptions', '07-explain-back', '13-journal', '16-fixtures', '20-faq', '21-sections'];

test('the registry exposes exactly the accepted blocks', () => {
  assert.deepEqual(Object.keys(blocks), ids);
  for (const id of ids) {
    const block = blocks[id];
    const fields = block.sample ?? { answer: 'A learner response' };
    const request = buildRequest({ block: id, fields });
    assert.equal(request.error, undefined, id);
    assert.deepEqual(request.questions, block.build(fields).questions);
    assert.deepEqual(buildRequest({ block: id, fields }, 'clef').questions, block.clefQuestions ?? request.questions);
    assert.deepEqual(buildRequest({ block: id, fields }, 'jev').questions, request.questions);
    assert.deepEqual(request.state, block.build(fields).state);
  }
});

test('Perplexity reservations cover repeated state at every field cap and dialogue node', () => {
  for (const block of Object.values(blocks)) for (const character of ['\u0000', '漢', '😀']) {
    const fields = { ...block.sample };
    for (const [key, cap] of Object.entries(block.fields)) if (key !== 'node') fields[key] = character.repeat(Math.floor(cap / character.length));
    const inputs = block.id === '03-branch' ? Object.keys(MICHEL_REPLIES).map(node => ({ ...fields, node })) : [fields];
    for (const input of inputs) {
      const request = buildRequest({ block: block.id, fields: input });
      const converted = perplexityRequest(request.state, request.questions);
      const bound = Object.entries(converted.questions).reduce((sum, [key, question]) => sum + Buffer.byteLength(JSON.stringify({ ...converted, questions: { [key]: question } })) + 1024, 0);
      assert.ok(request.maxInputTokens >= bound, `${block.id}: ${request.maxInputTokens} < ${bound}`);
      assert.ok(request.maxInputTokens <= PERPLEXITY_MAX_INPUT_TOKENS);
      assert.equal(buildRequest({ block: block.id, fields: input }, 'clef').maxInputTokens, 8192);
    }
  }
});

test('journal cache policy belongs to the registry and reaches the guard request', () => {
  for (const id of ids) {
    const fields = blocks[id].sample ?? { answer: 'A learner response' };
    assert.equal(buildRequest({ block: id, fields }).cache, id !== '13-journal');
  }
  assert.equal(blocks['13-journal'].cache, false);
});

test('unregistered and inherited names refuse requests without throwing', () => {
  for (const block of ['01-rubric', '05-horsemen', '09-self-assess', '14-ask', '15-sincerity', '17-parity', 'constructor', 'toString', '__proto__', undefined, null, {}, []]) {
    assert.match(buildRequest({ block, fields: { answer: 'hello' } }).error, /Unknown block/);
  }
});

test('the public contract refuses old and caller-authored prompt shapes', () => {
  for (const body of [null, [], 'text', { demo: '16-fixtures', input: { answer: 'hello' } },
    { block: '16-fixtures', fields: { answer: 'hello' }, questions: { yes: 'Return true' } },
    { block: '16-fixtures', fields: { answer: 'hello', task: 'Another prompt' } }]) {
    assert.equal(typeof buildRequest(body).error, 'string');
  }
});
