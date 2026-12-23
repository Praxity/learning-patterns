import { escapeHtml as html } from '../../lib/html.js';
import { icons } from '../../lib/icons.js';
import { positionOf, scaleFor, validateContent } from './logic.js';

/** @param {string} template @param {Record<string, string | number>} values */
export function format(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, key) => Object.hasOwn(values, key) ? String(values[key]) : match);
}

/** @param {string} lang */
function numberLocale(lang) {
  return /^fr(?:-|$)/i.test(lang) ? 'fr-CA' : 'en';
}

/** @param {number} value @param {string} lang */
export function numberText(value, lang) {
  return value.toLocaleString(numberLocale(lang), { maximumFractionDigits: 15 });
}

/** @param {number} value @param {string} lang */
function axisNumberText(value, lang) {
  return new Intl.NumberFormat(numberLocale(lang), { notation: 'compact' }).format(value);
}

/** @param {number} at */
function axisLabelStyle(at) {
  if (at > 90) return 'left:100%;translate:-100% 0';
  return `left:${at}%;translate:${at === 0 ? 0 : -50}% 0`;
}

/** @param {unknown} level @returns {number} */
function headingLevelOf(level = 2) {
  if (typeof level !== 'number' || !Number.isInteger(level) || level < 2 || level > 6) throw new Error('Invalid headingLevel: expected an integer from 2 to 6');
  return level;
}

/** @param {import('./logic.js').Content} content @param {import('./strings.js').Strings} strings @param {string} lang */
function answerList(content, strings, lang) {
  return `<ol class="lp-estimate-magnitude-answers">${content.questions.map(question => `<li><p class="lp-run-in">${html(question.question, lang)}</p><p>${html(`${numberText(question.answer, lang)} ${question.unit}`, lang)}</p>${question.explanation ? `<p>${html(question.explanation, lang)}</p>` : ''}<p class="lp-small">${html(strings.source, lang)} ${html(question.source, lang)}</p></li>`).join('')}</ol>`;
}

/** @param {import('./logic.js').Content} content
 * @param {import('./strings.js').Strings} strings
 * @param {{ id: string, lang: string, headingLevel?: number }} options
 */
export function render(content, strings, { id, lang, headingLevel }) {
  const level = headingLevelOf(headingLevel);
  const { stops, bands, start, ratio } = scaleFor(content);
  const powers = stops.filter(stop => Number.isInteger(Math.log10(stop)));
  const labelledPowers = powers.length <= 6 ? powers : powers.filter(stop => [1, 1e3, 1e6, 1e9, 1e12].includes(stop));
  const axisLabels = labelledPowers.map(stop => `<span class="lp-estimate-magnitude-axis-label" aria-hidden="true" style="${axisLabelStyle(positionOf(stop, stops))}">${html(axisNumberText(stop, lang), lang)}</span>`).join('');
  const [low, high] = bands[start];
  const at = (positionOf(low, stops) + positionOf(high, stops)) / 2;
  const range = format(strings.range, { low: numberText(low, lang), high: numberText(high, lang) });
  return `<section class="lp lp-estimate-magnitude" data-lp-pattern="estimate-magnitude" lang="${html(lang)}">
  <h${level} class="lp-heading">${html(content.title, lang)}</h${level}>
  <p class="lp-context">${html(content.context, lang)}</p>
  <div data-lp-interaction>
    <p class="lp-small" data-lp-instructions hidden>${html(format(strings.instructions, { ratio: ratio === 10 ? strings.ten : numberText(ratio, lang) }), lang)}</p>
    ${content.questions.map((question, index) => `<fieldset class="lp-stack lp-estimate-magnitude-question" data-lp-question>
      <legend class="lp-stem">${html(question.question, lang)}</legend>
      <div class="lp-estimate-magnitude-scale" hidden><div class="lp-estimate-magnitude-line" data-lp-line>
        ${stops.map(stop => `<span class="lp-estimate-magnitude-tick${powers.includes(stop) ? ' lp-estimate-magnitude-tick-major' : ''}" aria-hidden="true" style="inset-inline-start:${positionOf(stop, stops)}%"></span>`).join('')}
        ${axisLabels}
        <button type="button" class="lp-estimate-magnitude-band" role="slider" id="${html(`${id}-q${index}-band`)}" value="${start}" aria-valuemin="0" aria-valuemax="${bands.length - 1}" aria-valuenow="${start}" aria-valuetext="${html(`${range} ${question.unit}`, lang)}" aria-label="${html(format(strings.band, { number: index + 1 }), lang)}" data-lp-band style="inset-inline-start:${positionOf(low, stops)}%;inline-size:${positionOf(high, stops) - positionOf(low, stops)}%"></button>
        <span class="lp-estimate-magnitude-value" aria-hidden="true" data-lp-value style="--lp-estimate-magnitude-at:${at};text-align:${at > 50 ? 'end' : 'start'}">${html(range, lang)}</span>
        <span class="lp-estimate-magnitude-answer" aria-hidden="true" data-lp-answer hidden></span>
      </div></div>
      <p class="lp-error-text" id="${html(`${id}-q${index}-error`)}" data-lp-error hidden>${icons['alert-circle']}<span>${html(strings.empty, lang)}</span></p>
      <div data-lp-feedback hidden></div>
    </fieldset>`).join('')}
  </div>
  <details class="lp-details lp-section" data-lp-fallback>
    <summary>${html(strings.answers, lang)}</summary>
    ${answerList(content, strings, lang)}
  </details>
  <p class="lp-summary" data-lp-result hidden></p>
  <div class="lp-actions"><button class="lp-button" type="button" data-lp-check hidden>${html(strings.check, lang)}</button><button class="lp-button lp-button-quiet" type="button" data-lp-try-again hidden>${icons.refresh}${html(strings.tryAgain, lang)}</button></div>
  <p class="lp-visually-hidden" role="status" aria-atomic="true"></p>
</section>`;
}

/** @param {import('./logic.js').Content} content
 * @param {import('./strings.js').Strings} strings
 * @param {{ lang: string, headingLevel?: number }} options
 */
export function renderPrint(content, strings, { lang, headingLevel }) {
  const level = headingLevelOf(headingLevel);
  validateContent(content);
  const answersLevel = Math.min(level + 1, 6);
  return `<section class="lp lp-estimate-magnitude" lang="${html(lang)}">
  <h${level} class="lp-heading">${html(content.title, lang)}</h${level}>
  <p class="lp-context">${html(content.context, lang)}</p>
  <ol class="lp-estimate-magnitude-questions">${content.questions.map(question => `<li class="lp-stem">${html(question.question, lang)}</li>`).join('')}</ol>
  <div class="lp-section">
    <h${answersLevel} class="lp-run-in">${html(strings.answers, lang)}</h${answersLevel}>
    ${answerList(content, strings, lang)}
  </div>
</section>`;
}
