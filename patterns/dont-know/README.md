---
title: '"I don''t know" as an answer'
title_fr: « Je ne sais pas » comme réponse
summary: Answer a quiz with an "I don't know" option, then see your score, explanations and questions to review.
section: choose
ai: no
offline: yes
learners: not tried
---
# "I don't know" as an answer

Answer a quiz with an "I don't know" option. See your score, explanations and questions to review.

## Use it when

- Use it for short practice quizzes where learners need a way to say they are unsure.

## Avoid it when

- When you need a graded result and haven't tested the scoring with learners, use a quiz without penalties. Penalties may discourage guessing.

## Before you use it

Set points for right, wrong and unknown answers. Write the correct answer and an explanation for each question.

## How it works

1. The learner answers each question or chooses "I don't know". The scoring rule sits above the questions.
2. If any are blank, "Check my answers" asks them to finish.
3. Each answer gets a mark, and its explanation appears whether it was right or wrong. Wrong answers and "I don't know" also show the correct answer.
4. The score appears, with links back to the questions they got wrong or didn't know.
5. "Start over" clears everything.

## Write this in .prax

In Praxity's `.prax` format, an "I don't know" option is a setting on an ordinary single-answer `choice` question. Studio adds the option itself, so authors do not write it among the answers. Option narration reads it last, and reporting identifies it as a "don't know" response.

Studio does not use this library's configurable right/wrong/unknown points. An "I don't know" answer counts as answered and earns no points. Ordinary choices can report this response to the LMS; xAPI reports it as unsuccessful.

English, unscored practice (Praxity Studio from commit `c57f57b`, 2026-10-08):

```prax
---
lang: en
---
# Shapes

::: choice What describes a triangle? {dontKnow=true scored=false required=false}
correct: A triangle has three straight sides.
incorrect: Count the straight sides of a triangle.
(x) A shape with three straight sides
( ) A shape with four straight sides
:::
```

French, unscored practice (Praxity Studio from commit `c57f57b`, 2026-10-08):

```prax
---
lang: fr
---
# Les instruments de mesure

::: choice Quel instrument mesure la température ? {dontKnow=true scored=false required=false}
correct: Un thermomètre mesure la température.
incorrect: Un chronomètre mesure une durée.
(x) Un thermomètre
( ) Un chronomètre
:::
```

Private practice (Praxity Studio from commit `ad4952f`, 2026-10-18):

```prax
---
lang: en
---
# Units of time

::: choice How many minutes are in one hour? {dontKnow=true private=true scored=false required=false}
correct: One hour contains 60 minutes.
incorrect: An hour is divided into 60 equal minutes.
(x) 60 minutes
( ) 100 minutes
:::
```

Private practice answers stay in the learner's browser and are not sent to the LMS; private questions must be optional, unscored and outside question groups.

See the [Studio grammar reference](https://github.com/Praxity/studio/blob/389ba9a12a5644f60fac8a750fefa4cac0a6974b/docs/prax-format/reference/blocks-assessments.md#choice) for supported settings and output limits.

## Evidence

When learners can withhold an answer, the answers they give are more accurate. The gain depends on how well they judge their knowledge ([Koriat and Goldsmith, 1996](https://doi.org/10.1037/0033-295X.103.3.490)). University College London has used certainty-based marking in its exams. It rewards learners for being honest about how sure they are ([Gardner-Medwin and Curtin, 2006](https://static.physoc.org/app/uploads/2019/01/22204005/ucl06_teachwkshop2.pdf)).

An "I don't know" option reduced guessing in a vocabulary test but also hid partial knowledge ([Zhang, 2013](https://eric.ed.gov/?id=EJ1027592)). In several studies, penalties led women to skip more questions than men. Removing penalties narrowed score gaps ([Baldiga, 2014](https://doi.org/10.1287/mnsc.2013.1776); [Coffman and Klinowski, 2020](https://doi.org/10.1073/pnas.1920945117)).

The pattern follows Freire's and hooks's critique of teaching that treats teachers as knowing everything and learners as knowing nothing. See Freire, *Pedagogy of the Oppressed*, 1970, and hooks, *Teaching to Transgress*, 1994. In five studies, people who recognised the limits of their knowledge were slightly more likely to seek challenges, persist or put in effort when learning ([Porter et al., 2020](https://doi.org/10.1016/j.lindif.2020.101888)).

This scoring rule and its effect on test anxiety have not been tested. Keep wrong-answer penalties low-stakes.

## Accessibility

Follows the shared baseline in the root README.

Write a label for every option and explain the correct answer. Without JavaScript, learners can choose answers and open the answers and explanations, but get no calculated score.

## Content fields

Content is plain text. Rendering escapes HTML characters.

| Field | Meaning |
| --- | --- |
| `title` | Nonempty quiz title in the header. |
| `questions` | At least one question, in display order. |
| `questions[].id` | Unique question id using letters, digits, underscores or hyphens. |
| `questions[].text` | Question text shown as the fieldset legend. |
| `questions[].options` | One to six authored options. Ids must be unique within the question. |
| `questions[].options[].id` | Id using letters, digits, underscores or hyphens. `dont-know` is reserved. |
| `questions[].options[].text` | Option label. |
| `questions[].correct` | Id of an option in this question. |
| `questions[].explanation` | Reason for the correct answer. Shown after every answer, right or wrong, and without JavaScript. |
| `points.right`, `points.wrong`, `points.unknown` | Authored finite numbers, including fractions or negative values. |

`validateContent` rejects unknown fields, empty strings, duplicate ids and invalid correct-option references. Whitespace-only strings are allowed. It supplies the cross-field checks that ordinary JSON Schema tools need, recorded as `x-uniqueBy` and `x-optionReference`.

## Logic

Each question accepts at most six authored options. "I don't know" makes seven choices.

Authored text is capped at 120 characters for titles and labels, 400 for questions and prompts, 300 for options, and 1,500 for answers, explanations and passage text. The schema gives each field's limit; `validateContent` enforces it.

`logic.js` has no DOM code. Hosts can build their own interface.

| Export | Returns |
| --- | --- |
| `DONT_KNOW` | The reserved option identity `dont-know`. |
| `validateContent(content)` | Nothing. Throws an `Error` naming the first bad field. |
| `score(content, picks)` | `{ points, total, right, wrong, unknown, unanswered }`. Each group contains question identities in content order. `points` and `total` keep full precision; `total` is `questions.length * points.right`. Missing picks are unanswered. Invalid picks throw. |
| `validateState(content, value)` | A copied `{ picks, shown }`, or `null` for invalid saved state. A shown result requires complete picks. |
| `displayPoints(value, positive = false, lang = 'en')` | Localized text rounded to hundredths, with a mathematical minus and an optional plus sign. |
| `format(template, values)` | Text with known `{key}` placeholders replaced once. Inserted values stay literal. |

Without JavaScript, choose answers with the radios, then open "Answers" for correct options and explanations.

`points` must satisfy `right > unknown >= wrong`. Only the displayed text is rounded to hundredths.

The example scores +1 for right, −1 for wrong and 0 for "I don't know". Submission locks answers until reset. The decorative score ring stays between empty and full. It is empty for negative scores or nonpositive totals. Text always shows the actual score. Zero counts and empty review lists are hidden.

Pass `state: { read, write }` to save `{ picks: { [questionId]: optionId | 'dont-know' }, shown }`. Invalid state is ignored. Partial picks restore when `shown` is false. Shown results require complete picks and restore silently. Each pick, submission and reset saves state. Repeated enhancement returns the same instance. `destroy()` removes listeners, errors and results and restores native answers.

## Use it

Copy `patterns/dont-know/` and `lib/`, keeping their relative paths. Link `lib/base.css`, then `patterns/dont-know/pattern.css`. Use a unique id prefix per instance. Render on the server; call `enhance` in the browser.

```js
import { render } from './patterns/dont-know/render.js';
import { enhance } from './patterns/dont-know/enhance.js';
import { strings } from './patterns/dont-know/strings.js';
const content = {
  title: 'Money basics',
  questions: [{ id: 'fund', text: 'What is an emergency fund for?',
    options: [{ id: 'unexpected', text: 'Unexpected expenses' }],
    correct: 'unexpected', explanation: 'It covers unexpected expenses.' }],
  points: { right: 1, wrong: -1, unknown: 0 }
};
document.querySelector('main').innerHTML = render(content, strings.en, { id: 'practice', lang: 'en' });
const instance = enhance(document.querySelector('[data-lp-pattern]'), { content, strings: strings.en });
```

### Accessibility details

Question numbers are captions inside each legend. "I don't know" is last, after an "or" divider. Each unanswered question has a focus button beside Check. Answering it removes only its own error and button. The button scrolls its legend into view only when needed before focusing its first option. Explanations are plain body text under the options.

- Each unanswered question has one error message linked to its group. Its options expose an invalid state. Focus moves to the first unanswered option.
- Submission focuses the score to announce it once. The status region stays silent. Review links focus the question they name.
- Start over focuses the first option. Saved results restore without moving focus or making an announcement.

## Adapt it with your agent

> Rewrite the dont-know examples for [topic] and [audience]. Keep `{ title, questions: [{ id, text, options: [{ id, text }], correct, explanation }], points: { right, wrong, unknown } }`. Use descriptive unique option ids and valid correct-option references. Reserve `dont-know` for the uncertainty option. Explain why the correct answer is right, for learners who got it right as well as those who missed it. Keep English and Québec French together; use vous in French. A model may only choose authored messages. Follow the pattern contract, including state, accessibility and CSS tokens. Update tests and show both languages for review. Keep the limits on untested scoring and penalties.

## Related patterns

- [Prolific questions](../prolific-questions/README.md)
- [Pre-test to skip sections](../test-out/README.md)

## Help improve this pattern

Tried it with learners? [Tell me what happened](https://github.com/Praxity/learning-patterns/issues/new?template=pattern-feedback.yml&pattern=%22I%20don%27t%20know%22%20as%20an%20answer). You can also [suggest a change to this page](https://github.com/Praxity/learning-patterns/edit/main/patterns/dont-know/README.md).

## Licence

MIT. Keep the [licence notice](../../LICENSE) with copied code.
