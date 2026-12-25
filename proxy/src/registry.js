import d02 from './demos/02-live.js';
import d03 from './demos/03-branch.js';
import d06 from './demos/06-misconceptions.js';
import d07 from './demos/07-explain-back.js';
import d13 from './demos/13-journal.js';
import d16 from './demos/16-fixtures.js';
import d20 from './demos/20-faq.js';
import d21 from './demos/21-sections.js';

export const blocks = Object.fromEntries([
  { ...d02, perplexityMaxInputTokens: 40960 },
  { ...d03, perplexityMaxInputTokens: 16384 },
  { ...d06, perplexityMaxInputTokens: 16384 },
  { ...d07, perplexityMaxInputTokens: 40960 },
  { ...d13, perplexityMaxInputTokens: 57344, cache: false },
  { ...d16, perplexityMaxInputTokens: 49152 },
  { ...d20, perplexityMaxInputTokens: 8192 },
  { ...d21, perplexityMaxInputTokens: 8192 },
].map(block => [block.id, { ...block, maxInputTokens: 8192 }]));
