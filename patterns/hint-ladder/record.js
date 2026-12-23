import { progress, start } from './logic.js';

/** @param {import('./logic.js').Content} content
 * @param {import('./logic.js').LearnerState | null} before
 * @param {import('./logic.js').LearnerState} after
 * @returns {import('../../lib/record.js').LearningEvent[]} */
export function events(content, before, after) {
  const was = progress(content, before ?? start()), now = progress(content, after);
  if (was.done) return now.done ? [] : [{ type: 'started-over' }];
  if (now.done) return [
    { type: 'answered', item: 'second', response: after.followUp ?? '', correct: now.followUp === 'right', try: 1, help: 0 },
    { type: 'finished' }
  ];
  if (now.tries > was.tries) return [{ type: 'answered', item: 'first', response: after.tries.at(-1) ?? '', correct: now.first === 'solved', try: now.tries, help: now.hints }];
  const opened = before?.opened ?? 0;
  if (after.opened > opened) return [{ type: 'helped', item: 'first', help: after.opened > content.hints.length ? 'worked' : 'hint', number: after.opened }];
  return [];
}
