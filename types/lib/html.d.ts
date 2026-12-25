/** @param {string} value @param {string} [lang] @param {{ literal?: boolean }} [options]
 * @returns {string} */
export function escapeHtml(value: string, lang?: string, { literal }?: {
    literal?: boolean;
}): string;
/** @param {string} value @param {string} [lang] @returns {string} */
export function frenchTypography(value: string, lang?: string): string;
/** @param {Intl.DateTimeFormat} format @param {Date} date @returns {string} */
export function dateText(format: Intl.DateTimeFormat, date: Date): string;
