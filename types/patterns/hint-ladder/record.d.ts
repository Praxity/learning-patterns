/** @param {import('./logic.js').Content} content
 * @param {import('./logic.js').LearnerState | null} before
 * @param {import('./logic.js').LearnerState} after
 * @returns {import('../../lib/record.js').LearningEvent[]} */
export function events(content: import("./logic.js").Content, before: import("./logic.js").LearnerState | null, after: import("./logic.js").LearnerState): import("../../lib/record.js").LearningEvent[];
