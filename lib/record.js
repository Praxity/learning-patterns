/** @typedef {{ type: 'answered', item: string, response: string, correct: boolean | null, try: number, help: number }} Answered */
/** @typedef {{ type: 'helped', item: string, help: 'hint' | 'worked', number: number }} Helped */
/** @typedef {Answered | Helped | { type: 'finished' | 'started-over' }} LearningEvent */

/** @template Content, State
 * @param {{ read(): unknown, write(value: State): void } | undefined} state
 * @param {{ content: Content, validateState(content: Content, value: unknown): State | null, events(content: Content, before: State | null, after: State): LearningEvent[], record(event: LearningEvent): void }} options
 * @returns {{ read(): unknown, write(value: State): void }} */
export function recorded(state, { content, validateState, events, record }) {
  let before = validateState(content, state?.read());
  return {
    read: () => state?.read(),
    write(value) {
      const happened = events(content, before, value);
      before = value;
      try { state?.write(value); } finally { happened.forEach(record); }
    }
  };
}
