/** @param {string} template @param {Record<string, string | number>} values */
export function format(template: string, values: Record<string, string | number>): string;
/** @param {number} value @param {string} lang */
export function numberText(value: number, lang: string): string;
/** @param {import('./logic.js').Content} content
 * @param {import('./strings.js').Strings} strings
 * @param {{ id: string, lang: string, headingLevel?: number }} options
 */
export function render(content: import("./logic.js").Content, strings: import("./strings.js").Strings, { id, lang, headingLevel }: {
    id: string;
    lang: string;
    headingLevel?: number;
}): string;
/** @param {import('./logic.js').Content} content
 * @param {import('./strings.js').Strings} strings
 * @param {{ lang: string, headingLevel?: number }} options
 */
export function renderPrint(content: import("./logic.js").Content, strings: import("./strings.js").Strings, { lang, headingLevel }: {
    lang: string;
    headingLevel?: number;
}): string;
