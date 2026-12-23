import { progress, start } from './logic.js';

/** @param {import('./logic.js').Content} content
 * @param {import('./logic.js').LearnerState | null} before
 * @param {import('./logic.js').LearnerState} after
 * @returns {import('../../lib/record.js').LearningEvent[]} */
export function events(content, before, after) {
  const was = progress(content, before ?? start()), now = progress(content, after);
  if (now.done && !was.done) return [{ type: 'answered', item: 'second', response: after.followUp ?? '', correct: now.followUp === 'right', try: 1, help: 0 }];
  if (now.tries > was.tries) return [{ type: 'answered', item: 'first', response: after.tries.at(-1) ?? '', correct: now.first === 'solved', try: now.tries, help: now.hints }];
  return [];
}
