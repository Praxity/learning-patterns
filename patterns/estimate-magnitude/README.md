---
title: Estimate magnitude
title_fr: Estimer l’ordre de grandeur
summary: Slide a range until it holds your estimate, then see which answers your ranges caught.
section: estimate
ai: no
offline: yes
learners: not tried
---
# Estimate magnitude

Slide a range until it holds your estimate, then see which answers your ranges caught.

## Use it when

- Learners need a sense of scale for a quantity and tend to give one confident number.
- Getting the size right matters more than the exact figure: tens, hundreds or thousands.

## Avoid it when

- When quantities are below one or answers must be exact, use a numeric question with a checked answer.
- When learners need to predict a trend, use [Draw your guess](../draw-your-guess/README.md). For shares of one total, use [Split by proportion](../split-by-proportion/README.md).

## Before you use it

Write three to five questions, each with its answer, the reason for it and a source. Give enough context to reason toward each answer. Choose ranges whose high end is 10, 100 or 1,000 times the low end.

## How it works

1. The learner reads a short context and three to five questions with numeric answers.
2. For each question, they place a range on a logarithmic scale by dragging it, tapping the track, or using the arrow keys, Home and End.
3. "Check my ranges" marks each real answer on its track, says whether it is in the range, below it or above it, gives the reason and the source, and counts the answers that fell inside their ranges.
4. "Start over" clears the ranges.

## Evidence

This interaction has not been tested with learners. Its score counts answers inside fixed ranges. It does not measure how well learners choose a range's width or estimate their own uncertainty.

People's ranges for a quantity are often too narrow for how sure they say they are ([Soll and Klayman, 2004](https://doi.org/10.1037/0278-7393.30.2.299)). This pattern fixes the width to practise order of magnitude.

The sample figures and records are made up. The quantities can be reasoned toward from 120 staff, about 3% off sick, about one support ticket each month and about one cup each working day.

## Accessibility

Follows the shared baseline in the root README.

Give each question a clear unit and a source for its answer. Without JavaScript, learners can read the questions and open the answers, units and sources, but cannot move ranges.

## Content fields

Content is plain text. Rendering escapes HTML characters. Keep English and Québec French examples together.

| Field | Meaning |
| --- | --- |
| `title` | Heading above the context and questions, up to 120 characters. |
| `context` | What learners know before estimating, up to 1,500 characters. |
| `ratio` | Optional high-to-low ratio for every band: 10, 100 or 1,000. Defaults to 10. |
| `questions` | Three to five questions in display order. |
| `questions[].question` | Question legend, up to 400 characters. |
| `questions[].unit` | Unit after the range and answer, up to 120 characters. |
| `questions[].answer` | Finite number from 1 through 1e12. Fractions above one are allowed. |
| `questions[].source` | Source shown with the answer, up to 1,500 characters. |
| `questions[].explanation` | Optional reason for the answer, up to 1,500 characters. Shown after the check whether or not the range held the answer, and in the answer list. |

Required strings must contain visible text. Unknown fields are rejected. Choose quantities a newcomer can reason toward from the context, such as staff numbers or working days.

## Logic

Every range has the same width. By default its high end is ten times its low end, such as 50 to 500. Authors can set the ratio to 10, 100 or 1,000. Learners move ranges but can't resize them.

`logic.js` contains pure validation, scale generation and scoring. Studio can import it without a DOM.

| Export | Returns |
| --- | --- |
| `validateContent(content)` | Nothing. Throws an `Error` naming the bad field. |
| `scaleFor(content)` | `{ stops, bands, start, ratio }`. Integer stops follow 1, 5, 10, 50 and so on, ending at the first stop at least `ratio` times the largest answer. Bands are `[low, high]` values; `start` is the middle band's index. |
| `bandsFor(stops, ratio = 10)` | `[low, high][]`, starting at each stop and ending at the furthest stop within the ratio. Pass generated integer stops and a ratio of 10, 100 or 1,000. Generated scales always give full bands. Invalid ratios throw. |
| `positionOf(value, stops)` | Percentage along the logarithmic scale. Pass positive values and generated stops. |
| `score(content, ranges)` | `{ count, total, items }`. Each item is `{ low, high, answer, relation }`, with relation `inside`, `below` or `above`. Both boundaries count as inside. `ranges` contains one valid band index per question. Invalid ranges throw. |
| `validateState(content, value)` | Copied `{ ranges, touched, shown }` or `null`. Checked state requires every range to be touched. Untouched ranges must be at the starting band. |

`render.js` also exports `format(template, values)`, which replaces known placeholders once, and `numberText(value, lang)`, which formats numbers in English or Canadian French.

Without JavaScript, the task, context and question legends remain readable while "Answers" is closed. Open it to read each answer, unit, reason and source. Slider instructions, sliders and Check stay hidden.

Optional `state: { read, write }` stores `{ ranges, touched, shown }`. Range indexes and touched flags follow question order. Keep the content unchanged while reusing state. Invalid saved values are ignored. Saved results restore silently without moving focus. Setting a range, checking and resetting write state. Host state errors propagate.

To record what learners answered, wrap the state adapter. Nothing is recorded or sent unless you do. Do this in the page, not on your server: a server that compares saved work can miss an answer.

```js
import { recorded } from './lib/record.js';
import { validateState } from './patterns/estimate-magnitude/logic.js';
import { events } from './patterns/estimate-magnitude/record.js';

const state = recorded(savedState, { content, validateState, events, record: event => sendToYourServer(event) });
```

Checking sends one event for each question:

```js
{ type: 'answered', item: 'question-1', response: '1-10', correct: true, try: 1, help: 0 }
```

`item` numbers the questions in order, and `response` is the range from low to high. `try` is always 1 and `help` is always 0. A second event for the same question means the learner started over, and may have seen the answer, or the saved work was lost.

Repeated enhancement returns the same instance. `destroy()` removes listeners, cancels pending focus, unlocks controls, clears results and restores the native answer disclosure.

## Use it

The title heading comes before the plain context and question legends.

Copy `patterns/estimate-magnitude/` and `lib/`, keeping relative paths. Link `lib/base.css`, then `patterns/estimate-magnitude/pattern.css`. Give each instance a unique id prefix.

The title is an `h2` by default. To fit it into your page's outline, pass `headingLevel`, an integer from 2 to 6. Your page keeps the `h1`. Any other value throws an error.

```js
import { render } from './patterns/estimate-magnitude/render.js';
import { enhance } from './patterns/estimate-magnitude/enhance.js';
import { strings } from './patterns/estimate-magnitude/strings.js';
import content from './patterns/estimate-magnitude/examples/en.json' with { type: 'json' };

// Render on the server. Enhance the resulting section in the browser.
const markup = render(content, strings.en, { id: 'office', lang: 'en' });
const instance = enhance(document.querySelector('[data-lp-pattern="estimate-magnitude"]'), { content, strings: strings.en });
```

### Print version

`renderPrint` returns static HTML for a handout. The numbered questions come first. The answer key gives each quantity, unit, reason and source in question order. All answers are visible, even if the learner hasn't tried the activity.

```js
import { renderPrint } from './patterns/estimate-magnitude/render.js';
import { strings } from './patterns/estimate-magnitude/strings.js';
import content from './patterns/estimate-magnitude/examples/en.json' with { type: 'json' };

const printable = renderPrint(content, strings.en, { lang: 'en', headingLevel: 3 });
```

Insert `printable` into the body of a separate handout page and link the same two stylesheets. If you place the handout beside the interactive activity on the same page, hide the handout on screen and show only the handout when printing. The answer key is in the page source either way. Leave the handout unenhanced. It has no controls, element IDs or `data-lp-pattern` attribute.

`headingLevel` sets the title level just as in `render`. The answer key sits one level below the title. When the title is an `h6`, the answer key also uses `h6`.

### Accessibility details

- Each question has a fieldset and legend. The legend names the group. Its band is a button with slider semantics and its own short name, "Range for question 1", so screen readers say the question once and lists of controls tell the bands apart.
- Arrow keys move one stop. Home and End select the first and last bands. Track taps provide an alternative to dragging.
- `aria-valuetext` gives both bounds and the unit. After checking, it also gives the answer and whether it was caught or missed.
- Each range must be deliberately set before checking, so the middle starting position is not a hint. Missing ranges get linked errors; focus stays on Check.
- Feedback uses words and icons as well as colour. One status region announces validation, the summary or the reset once. Slider changes use their value semantics.
- Check moves focus to Start over through the shared lock helper. Start over restores the existing controls and focuses the first band after layout.
- Forced colours preserve tracks, bands, answer markers and focus outlines. There is no animation; shared reveal scrolling respects reduced motion.
- The logarithmic scale has longer ticks at powers of ten and shorter ticks at five times each power. Up to six powers are all labelled; longer scales label only 1, 1K, 1M, 1B and 1T when present, with Canadian French equivalents. Axis numbers use the normal small text size and sit centred on their ticks, except the first sits flush left and labels beyond 90% sit flush right. Range labels use the band's midpoint and shift inward near either end. After checking, a diamond marks the true value on the line; the feedback below gives its number and unit.

## Adapt it with your agent

> Adapt the Estimate magnitude examples for [topic] and [audience]. Keep `{ title, context, ratio, questions: [{ question, unit, answer, explanation, source }] }`, with optional `ratio` defaulting to 10. Write three to five questions with quantities from 1 through 1e12, using context a newcomer can reason from. Supply each real answer, the reasoning that leads to it and its source. Keep the fixed-ratio bands, logarithmic stops, keyboard and pointer controls, sources, no-JS answers, state and Start over. Write English and Québec French together, using vous. Update examples and tests. Show both languages for review.

## Related patterns

- [Draw your guess](../draw-your-guess/README.md)
- [Split by proportion](../split-by-proportion/README.md)

## Help improve this pattern

Tried it with learners? [Tell me what happened](https://github.com/Praxity/learning-patterns/issues/new?template=pattern-feedback.yml&pattern=Estimate%20magnitude). You can also [suggest a change to this page](https://github.com/Praxity/learning-patterns/edit/main/patterns/estimate-magnitude/README.md).

## Licence

MIT. Keep the [licence notice](../../LICENSE) with copied code.
