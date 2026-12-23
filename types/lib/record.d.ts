/** @typedef {{ type: 'answered', item: string, response: string, correct: boolean | null, try: number, help: number }} LearningEvent */
/** @template Content, State
 * @param {{ read(): unknown, write(value: State): void } | undefined} state
 * @param {{ content: Content, validateState(content: Content, value: unknown): State | null, events(content: Content, before: State | null, after: State): LearningEvent[], record(event: LearningEvent): void }} options
 * @returns {{ read(): unknown, write(value: State): void }} */
export function recorded<Content, State>(state: {
    read(): unknown;
    write(value: State): void;
} | undefined, { content, validateState, events, record }: {
    content: Content;
    validateState(content: Content, value: unknown): State | null;
    events(content: Content, before: State | null, after: State): LearningEvent[];
    record(event: LearningEvent): void;
}): {
    read(): unknown;
    write(value: State): void;
};
export type LearningEvent = {
    type: "answered";
    item: string;
    response: string;
    correct: boolean | null;
    try: number;
    help: number;
};
