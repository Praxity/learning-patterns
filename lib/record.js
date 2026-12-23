/** @typedef {{ type: 'answered', item: string, response: string, correct: boolean | null, try: number, help: number }} LearningEvent */

/** @template Content, State
 * @param {{ read(): unknown, write(value: State): void } | undefined} state
 * @param {{ content: Content, validateState(content: Content, value: unknown): State | null, events(content: Content, before: State | null, after: State): LearningEvent[], record(event: LearningEvent): void }} options
 * @returns {{ read(): unknown, write(value: State): void }} */
export function recorded(state, { content, validateState, events, record }) {
  /** @type {State | null} */
  let before = null;
  return {
    read() {
      const saved = state?.read();
      before = validateState(content, saved);
      return saved;
    },
    write(value) {
      const happened = events(content, before, value);
      before = value;
      try { state?.write(value); } finally { for (const event of happened) record(event); }
    }
  };
}
