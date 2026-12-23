---
title: Journal entry with a nudge
title_fr: Entrée de journal avec un petit rappel
summary: Reflect on your week, save your entry and ask for a question or support message.
section: write
ai: yes
offline: yes
learners: not tried
---
# Journal entry with a nudge

Reflect on practising assertiveness this week. Save your entry in your tab or ask for one optional question.

The AI only knows this sample's topic, practising assertiveness. For another topic, leave the AI off or have a developer change and test its checks on the server. With the AI off, learners see all four reflection questions, with a support message below them. You write the questions and the message. To turn the AI off, leave out the `ask` option described under Use it.

## Use it when

- Learners reflect on what they tried, and their entries stay too vague to learn from.

## Avoid it when

- When you need to detect distress or alert someone, use a support process with people responsible for responding. This pattern cannot do that reliably.
- When learners need a checklist for an answer, use [Check your own answer](../self-check/README.md).

## Before you use it

It needs a server running a model. Without the decision model, all four questions open, with the support text below them. The entry stays in the browser tab, and saving sends nothing.

The distress check is unreliable and contacts no one. Replace the support text with real help for every learner, and test the model with your own examples.

## How it works

1. The learner writes about their week under today's date and selects "Save".
2. "Get a suggestion" sends the entry to the decision model, which picks one follow-up question, a completion message or a support message.

Without the decision model, all four questions open, with the support text below them. Without JavaScript, the learner can write and read the questions but can't save.

## Evidence

A review of 29 studies in health professions identified guidance and a supportive setting as conditions for reflection ([Mann et al., 2009](https://doi.org/10.1007/s10459-007-9090-2)). Asking what to try and when draws on research about linking a future situation to an action ([Gollwitzer and Sheeran, 2025](https://doi.org/10.1146/annurev-psych-021524-110536)). Optional questions follow guidance on teaching that supports learner choice ([Reeve and Halusic, 2009](https://doi.org/10.1177/1477878509104319)). Detecting distress in text is unreliable: a review of 75 studies of mental-health prediction from social media found problems with how labels were defined and validated ([Chancellor and De Choudhury, 2020](https://doi.org/10.1038/s41746-020-0233-7)). The support message is a precaution. Offer help whether or not the decision model flags distress. The decision model was tested only on agent-written answers. Workplace reflection benefits, the one-question limit and distress detection have not been tested with learners.

## Accessibility

Meets the shared baseline in the root README.

Write a clear prompt and replace the support text with real help for your learners. Without JavaScript, learners can write and read the follow-up questions and support text, but cannot save.

## Content fields

All fields are escaped plain text.

| Field | Meaning |
| --- | --- |
| `prompt` | Page title and accessible name of the writing area. |
| `questions` | Four `{ id, text }` optional questions, ordered `situation`, `action`, `next_step`, `when`. |
| `complete` | Completion message with a decorative check icon when all four details are found. |
| `support` | Support message. Replace it with your real support details. |
| `supportNote` | Support text always available below the questions. |
| `saved` | Confirmation that Save kept the entry in this tab. |
| `changed` | Message when the entry changed during a pending suggestion. |

The proxy checks an assertiveness reflection. To change the task, change and evaluate its criteria too. Unknown fields, blank text and incorrect question order are rejected.

## Logic

The entry stays in the browser tab, and saving sends nothing. If the learner edits the entry while a suggestion loads, the suggestion is dropped and they can ask again.

Authored text is capped at 120 characters for titles and labels, 400 for questions and prompts, 300 for options, and 1,500 for answers, explanations and passage text. The schema gives each field's limit; `validateContent` enforces it.

`logic.js` imports `journalDecision`, the criterion order and input limit from `proxy/logic/13-journal.js`. That module owns the confidence gates and returns decisions without text. Replace `complete` in the bilingual examples to change the completion message. An uncertain criterion counts as missing. The lower distress gate favours showing support over missing a need for help.

| Export | Returns |
| --- | --- |
| `validateContent(content)` | Nothing; throws an `Error` naming the bad field. |
| `feedback(content, answers)` | `{ kind: 'support' \| 'complete', text }` or `{ kind: 'nudge', key, text }`. Invalid probabilities throw. |
| `validateAnswer(text)` | `{ ok: true, text }` or `{ ok: false, error: 'empty' \| 'tooLong' }`. Preserves whitespace. |
| `savedEntry(text, savedAt)` | `{ text, savedAt }`, or throws for invalid text or timestamp. |
| `validateState(value)` | A copied saved entry, or `null`. Accepts canonical UTC ISO timestamps and rejects extra fields. |
| `ANSWER_LIMIT` | The proxy-owned maximum entry length. |

Pass `state: { read, write }` to store an entry and its save date. Only Save writes to storage. Invalid saved entries are ignored. A failed read blocks overwriting unreadable storage. A failed write reports failure. Without an adapter, Save reports that saving is unavailable.

Repeated enhancement returns the same instance. `destroy()` cancels pending work, removes listeners and restores native questions and support text. The renderer accepts an optional `date: Date`; enhancement shows the saved entry’s local date after a restore or successful save, and local today before an entry exists.

## Use it

Copy this folder, `lib/`, `proxy/logic/13-journal.js` and `proxy/logic/shared.js`, preserving relative paths. Include `lib/base.css`, then `pattern.css`. Give each instance a unique id prefix.

```js
import { render } from './patterns/journal/render.js';
import { enhance } from './patterns/journal/enhance.js';
import { strings } from './patterns/journal/strings.js';
import { createAsk } from './lib/ask.js';
import { browserState } from './lib/browser-state.js';

const markup = render(content, strings.en, { id: 'weekly', lang: 'en' });
// Keeps the entry in this tab across reloads; denied storage makes Save say it couldn't keep it.
const state = browserState({ pattern: 'journal', lang: 'en', id: 'weekly' });
const ask = createAsk({ endpoint: '/api/patterns', fetch: window.fetch.bind(window) });
enhance(document.querySelector('[data-lp-pattern="journal"]'), { content, strings: strings.en, state, ask });
```

The shared client calls `ask('13-journal', { answer }, { challengeSlot, signal })`. Its data notice appears under "Get a suggestion". Turnstile appears inline when a request needs clearance. The proxy never caches entries. Missing `ask`, failed configuration, invalid answers or failed requests open the authored questions. The demo sends no entry text and uses fixed answers. Its adapter writes to sessionStorage only on Save; closing the tab clears the entry.

### Accessibility details

Text fields keep the full draft, including text over the limit. Checking or saving shows a linked length error instead of cutting text. Limits come from the existing logic constants. The sentence starter stays visible as a hint. The automatic action stays enabled while model configuration loads. An early press waits for configuration, then checks or uses the existing fallback.

Daily proxy caps show and announce the reason and midnight UTC reset once, keep focus in place and leave the fallback usable.

- The prompt labels the large writing area. Today’s date uses the page language.
- Each submitted result or save message uses one status region. Suggestions keep focus on the action; typing does not announce or request feedback.
- While a suggestion is pending, "Get a suggestion" keeps its label, and pressing it again sends nothing. "Reading…" appears beside it. If the suggestion takes more than a second, the status region says "Reading…" once.
- Native questions open immediately. Support text and questions remain available without the decision model or JavaScript.
- A failed suggestion opens the questions. If the suggestion button has focus, focus moves to the questions' disclosure before the button hides.
- Blocked storage reports that the entry was not saved and keeps the text available to copy.
- English and Québec French share the same fields.

## Adapt it with your agent

> Adapt the optional questions for [audience]. Keep the assertiveness reflection, four criterion IDs and their order. Keep authored questions and no scores. Use these real support details: [details]. Write English and Québec French together, using vous.

## Related patterns

- [Check your own answer](../self-check/README.md)
- [Your first answer replayed](../first-answer/README.md)

## Help improve this pattern

Tried it with learners? [Tell me what happened](https://github.com/Praxity/learning-patterns/issues/new?template=pattern-feedback.yml&pattern=Journal%20entry%20with%20a%20nudge). You can also [suggest a change to this page](https://github.com/Praxity/learning-patterns/edit/main/patterns/journal/README.md).

## Licence

[MIT](../../LICENSE). Keep the licence notice with copied code.
