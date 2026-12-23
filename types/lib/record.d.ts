/** @typedef {{ type: 'answered', item: string, response: string, correct: boolean | null, try: number, help: number }} Answered */
/** @typedef {{ type: 'helped', item: string, help: 'hint' | 'worked', number: number }} Helped */
/** @typedef {Answered | Helped | { type: 'finished' | 'started-over' }} LearningEvent */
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
export type Answered = {
    type: "answered";
    item: string;
    response: string;
    correct: boolean | null;
    try: number;
    help: number;
};
export type Helped = {
    type: "helped";
    item: string;
    help: "hint" | "worked";
    number: number;
};
export type LearningEvent = Answered | Helped | {
    type: "finished" | "started-over";
};
