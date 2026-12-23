import { score } from './logic.js';

/** @param {import('./logic.js').Content} content
 * @param {import('./logic.js').LearnerState | null} before
 * @param {import('./logic.js').LearnerState} after
 * @returns {import('../../lib/record.js').LearningEvent[]} */
export function events(content, before, after) {
  if (before?.shown) return after.shown ? [] : [{ type: 'started-over' }];
  if (!after.shown) return [];
  return [
    ...score(content, after.ranges).items.map(({ low, high, relation }, index) => /** @type {const} */ ({
      type: 'answered', item: `question-${index + 1}`, response: `${low}-${high}`, correct: relation === 'inside', try: 1, help: 0
    })),
    { type: 'finished' }
  ];
}
