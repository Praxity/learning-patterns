/** @param {string} value @param {string} [lang] @param {{ literal?: boolean }} [options]
 * @returns {string} */
export function escapeHtml(value, lang = 'en', { literal = false } = {}) {
  if (!literal) value = frenchTypography(value, lang);
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character] ?? character);
}


/** @param {string} value @param {string} [lang] @returns {string} */
export function frenchTypography(value, lang = 'en') {
  if (!/^fr(?:-|$)/i.test(lang)) return value;
  const space = /** @param {string} existing */ existing => existing.includes('\u00a0') ? '\u00a0' : '\u202f';
  /** @param {string} part */
  const format = part => part
      .replace(/(\d)[ \t\u00a0\u202f]+(?=\d{3}(?:\D|$))/g, (match, digit) => `${digit}${space(match)}`)
      .replace(/(?<=[^\s:;!?€£¥«])[ \t\u00a0\u202f]*([:;!?%$€£¥»])/g, (match, punctuation, offset, text) => {
        if (punctuation === ':' && /\d/.test(text[offset - 1]) && /\d/.test(text[offset + match.length] ?? '')) return match;
        return `${':%$€£¥»'.includes(punctuation) ? '\u00a0' : ';!?'.includes(punctuation) ? '\u202f' : space(match)}${punctuation}`;
      })
      .replace(/[ \t]+(?=[:;!?%$€£¥])/g, (match, offset, text) => ':%$€£¥'.includes(text[offset + match.length]) ? '\u00a0' : '\u202f')
      .replace(/«[ \t\u00a0\u202f]*/g, '«\u00a0')
      .replace(/(?<=[;!?])[ \t\u00a0\u202f]*»/g, '\u00a0»');
  const tokens = /(`+)[\s\S]*?\1|&(?:#[0-9]+|#x[0-9a-f]+|[a-z][a-z0-9]*);|[^\s<>`]+@[a-z0-9.-]+\.[a-z]{2,}|[a-z][a-z0-9+.-]*:\/\/[^\s<>`]+|(?:[a-z0-9-]+\.)+[a-z]{2,}[^\s<>`]*|(?:\.{0,2}\/|[\w.-]+[/?])[^\s<>`]+/gi;
  let result = '', at = 0;
  for (const match of value.matchAll(tokens)) {
    result += format(value.slice(at, match.index)) + match[0];
    at = match.index + match[0].length;
  }
  return result + format(value.slice(at));
}

/** @param {Intl.DateTimeFormat} format @param {Date} date @returns {string} */
export function dateText(format, date) {
  if (!/^fr(?:-|$)/i.test(format.resolvedOptions().locale)) return format.format(date);
  return format.formatToParts(date).map(({ type, value }) => type === 'day' && value === '1' ? '1er' : value).join('');
}
