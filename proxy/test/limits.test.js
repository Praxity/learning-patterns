import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAP_MESSAGES } from '../../lib/data-notice.js';
import { CAP_MESSAGES as proxyMessages } from '../src/limits.js';

test('the proxy refuses with the same limit messages the browser shows', () => {
  assert.equal(proxyMessages, CAP_MESSAGES);
});
