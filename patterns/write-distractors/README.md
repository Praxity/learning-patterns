---
title: Write the wrong options
title_fr: Rédiger les mauvaises réponses
summary: Answer from memory, write wrong options and explain the mistaken idea behind each, then compare with the author.
section: write
ai: no
offline: yes
learners: not tried
---
# Write the wrong options

Answer from memory, then write wrong options and name the mistaken idea behind each. Compare your options with the author's.

## Use it when

- Learners know enough to answer from memory and to explain common mistakes.

## Avoid it when

- When learners cannot yet answer from memory or explain common mistakes, use [Spot the misconception](../misconception/README.md), which gives feedback on their reasoning.
- When nobody can review whether the wrong options would tempt a learner, use [Check your own answer](../self-check/README.md).

## Before you use it

Write the correct answer, misconception labels and plausible wrong options for comparison. Choose how many wrong options learners write, from one to five. Plan for a person to review learners' options before using them in a quiz.

## How it works

1. The learner answers a question from memory, selects "Check my answer" to see the right answer, then says whether theirs was right. That choice isn't scored.
2. They write the requested wrong options and name the mistaken idea behind each, from a list, or choose "Something else" and describe it.
3. "Compare with the author's" puts the author's wrong options next to theirs. Theirs move into the comparison, so each shows once. "Same idea as the author" marks an idea the author used too, and a summary counts matching and extra ideas. The pattern compares the ideas only, so it tells learners to judge their own wording and never marks their options as right.
4. "Start over" clears their work.

## Write this in .prax

Write the question after `::: write-distractors` and its correct `answer:` before the first item. Each `::` item names a mistaken idea and pairs it with one `option:` containing a plausible wrong answer. `count` sets how many wrong options the learner writes, from 1 to 5; the default is 2. Studio creates the item IDs.

The learner answers from memory, checks the answer, rates their own answer, then writes wrong options and compares mistaken-idea labels. Matching labels does not grade the quality of the prose. Drafts stay on the device and send no response, score or completion record to the LMS.

Author these fields in the `.prax` source. Browser print includes current writing and revealed content. Native PDF produces a workbook; an explicit author answer sheet adds the correct answer and authored wrong options. Narration reads only the question.

English ([Studio source example](https://github.com/Praxity/studio/blob/389ba9a12a5644f60fac8a750fefa4cac0a6974b/docs/prax-format/examples/write-distractors/en.prax)):

```prax
---
lang: en
---
# Button names

::: write-distractors What should a button's accessible name tell the user? {count=2}
answer: The action the button performs.
:: Appearance replaces purpose
option: The button's colour.
:: Position replaces purpose
option: The button's position on the page.
:::
```

French ([Studio source example](https://github.com/Praxity/studio/blob/389ba9a12a5644f60fac8a750fefa4cac0a6974b/docs/prax-format/examples/write-distractors/fr.prax)):

```prax
---
lang: fr
---
# Le texte des liens

::: write-distractors Que doit indiquer le texte d’un lien vers un formulaire d’inscription ?
answer: La destination ou le but du lien.
:: Une consigne vague suffit
option: Seulement les mots « cliquez ici ».
:: La couleur suffit à expliquer la destination
option: Seulement la couleur du lien.
:::
```

See the [Studio grammar reference](https://github.com/Praxity/studio/blob/389ba9a12a5644f60fac8a750fefa4cac0a6974b/docs/prax-format/reference/blocks-interactive.md#write-distractors) for supported settings and output limits. These examples use Studio source revision `389ba9a`.

## Evidence

Giving your own answer helps you remember more than reading one. The average effect was 0.40 standard deviations across 86 studies ([Bertsch et al., 2007](https://doi.org/10.3758/BF03193441)). University students wrote questions about a lecture. A week later, they recalled about as much as students who answered practice questions ([Ebersbach, Feierabend and Nazari, 2020](https://doi.org/10.1002/acp.3639)). In five UK university science modules, students who were more active in writing, answering and discussing peers' multiple-choice questions tended to do slightly better in exams. This study shows a link, not that writing questions caused better scores ([Hardy et al., 2014](https://doi.org/10.1080/09500693.2014.916831)).

Linking each wrong option to a named misconception follows diagnostic test design ([Treagust, 1988](https://doi.org/10.1080/0950069880100204); [Eedi](https://www.eedi.com/news/from-wrong-answers-to-real-insights-how-we-used-a-kaggle-challenge-to-map-student-misconceptions)). Texts that explain why a misconception is wrong improved learning in a meta-analysis ([Schroeder and Kucera, 2022](https://doi.org/10.1007/s10648-021-09656-z)).

This pattern shows the right answer but does not explain why each misconception is wrong. Writing wrong options has not been tested as a learning activity.

## Accessibility

Follows the shared baseline in the root README.

Write clear labels for the mistaken ideas and explain your wrong options. Without JavaScript, learners can write an answer and open the right answer and the author's question, but cannot compare their own wrong options.

## Content fields

Content is plain text. Rendering escapes HTML characters.

| Field | Meaning |
| --- | --- |
| `question` | Question to answer. |
| `rightAnswer` | Right answer, shown after checking or in the native disclosure. |
| `misconceptions` | At least one named misconception, in select order. |
| `misconceptions[].id` | Unique letters, digits, underscores or hyphens. `other` is reserved for "Something else". |
| `misconceptions[].label` | Label in the select menu and results. |
| `authorOptions` | At least one wrong option for comparison. |
| `authorOptions[].text` | Authored wrong answer. |
| `authorOptions[].misconception` | An ID in `misconceptions`. |
| `count` | Positive safe integer. Number of wrong options to write; keep it small. The example uses two. |

Strings must be nonempty. Unknown fields, duplicate ids and invalid author references throw errors naming the field. Use `validateContent` for the cross-field checks recorded as `x-uniqueBy` and `x-reference`; ordinary JSON Schema tools need these checks.

## Logic

`count` is an integer from one to five, matching the bilingual authored count names.

Authored text is capped at 120 characters for titles and labels, 400 for questions and prompts, 300 for options, and 1,500 for answers, explanations and passage text. The schema gives each field's limit; `validateContent` enforces it.

`logic.js` has no DOM code. Hosts can use these functions to build their own interface.

| Function | Returns |
| --- | --- |
| `validateContent(content)` | Nothing. Throws an `Error` naming the first bad field. |
| `validateAnswer(text)` | `{ ok: true, text }` with trimmed text, or `{ ok: false, error }` with `emptyAnswer` or `longAnswer`. |
| `validateOptions(content, options)` | `{ ok: true, options }` with clean text, or `{ ok: false, errors }`. Each error has `{ option, field, code }`, with a zero-based option index. |
| `targetOf(content, option)` | The named target's label or the learner's custom description. Throws for an unknown target. |
| `coverage(content, options)` | `{ targeted, missed, extra, matches }`. The first three fields hold unique target labels. `matches` holds one boolean per learner option. |
| `coverageMessage(content, options)` | `{ authorTargeted, authorTotal, ownExtra, untargeted }`. Counts unique targets in the author's options and the learner's extra targets. `untargeted` holds missed author labels in author-option order. |
| `validateState(content, value)` | A copy of valid `{ answer, hadIt, options, shown }` state, or `null`. Oversized answers keep their full text and options with `hadIt: null`, `shown: false`. Legacy `{ options, shown }` restores as a draft with `answer: ''`, `hadIt: null`, `shown: false`. |
| `optionKey(index)` | A letter key for a zero-based index: `0` gives A, `1` gives B, `26` gives AA. Throws for an index that is not a nonnegative safe integer. |

The initial learner answer must be nonblank and at most `MAX_ANSWER` (`2000`) UTF-16 code units after trimming, matching first-answer. Check refuses an oversized answer with a field error and keeps the original text intact. The textarea has no `maxlength`, so pasted or restored text stays readable, selectable and copyable; leading and trailing whitespace does not consume the limit.

Each submitted option has `{ text, misconception, custom }`. Named targets use an empty `custom` string. Exported constants `MAX_OPTION`, `MAX_CUSTOM` and `OTHER` are `300`, `120` and `'other'`. Option and custom-description length checks count UTF-16 code units before trimming and collapsing whitespace. Comparison rejects the right answer and duplicate options after ignoring case and extra whitespace.

Coverage compares labels, ignoring case and extra whitespace. Custom labels can match authored labels. Repeated labels count once. `missed` lists only labels from the author's options; `extra` lists learner labels absent from those options. `coverageOne` or `coverageMany` formats counts above two question previews. Previews sit side by side at content widths of at least 40rem and stack below that.

Checking locks the first answer. The right answer has letter A; wrong options start at B. The heading writes counts two to five in words and larger counts in digits. The author's question appears after a valid comparison. Without JavaScript, learners can read the question, write an answer and open Right answer and The author's question.

Optional host state stores `{ answer, hadIt, options: [{ text, misconception, custom }], shown }`. `answer` is the learner's text. `hadIt` is `true` for Yes, `false` for Not quite, or `null` before that choice. Input and selection save drafts; comparison saves normalized options; Start over saves empty fields.

A saved draft with `hadIt: null` returns to the answer step, even if previously checked. An otherwise valid saved state with an oversized answer restores silently as an editable draft: the full answer and wrong options survive, while `hadIt` becomes `null` and `shown` becomes `false`. The learner must shorten and check the answer again before proceeding; no completed Check or comparison is restored. Legacy state keeps the wrong-option draft and requires the answer step again. Invalid state is ignored. Valid results restore silently. State adapter errors reach the host. Repeated enhancement returns the same instance.

The host decides how to collect submissions. The pattern uses no localStorage and keeps no suggestion list.

Override `--lp-*` tokens for colours, radius, fonts and focus. Defaults are in the root README.

Oversized wrong options and mistaken-idea descriptions restore intact as editable drafts, with comparison results cleared. Drafts have no storage ceiling; the host owns its total storage budget. Submission limits still apply.

## Use it

Copy this folder and `lib/`, keeping their relative paths. Link `lib/base.css`, then `patterns/write-distractors/pattern.css`. Render on your server with a unique id prefix for each instance.

```js
import { render } from './patterns/write-distractors/render.js';
import { strings } from './patterns/write-distractors/strings.js';
const markup = render(content, strings.en, { id: 'breaks', lang: 'en' });
```

`render.js` also exports `renderQuestionPreview(content, strings, options, { author, matches, heading })`, which returns escaped HTML for a read-only question. `options` holds wrong options; `matches` holds their comparison flags. `author` chooses the author's title, and `heading: false` omits it inside a labelled disclosure.

After inserting the server markup, enable the fields in the browser.

```js
import { enhance } from './patterns/write-distractors/enhance.js';
const instance = enhance(document.querySelector('[data-lp-pattern="write-distractors"]'), {
  content, strings: strings.en,
  state: { read: () => saved, write: value => { saved = value; } }
});
// Remove listeners and restore the native details when the host removes the interaction.
instance.destroy();
```

### Accessibility details

Wrong-option and custom-label fields also keep oversized drafts. Compare shows linked errors with the existing limits; option lengths still count before trimming.

- Each wrong option has a fieldset. Its legend names the option's letter and labels its answer field. Error messages name options by that letter. Other fields have visible labels. Errors link to their fields.
- Checking announces the right answer and keeps focus on Check my answer. Choosing Yes or Not quite focuses the next heading.
- An invalid comparison focuses the first error and announces how many fields need fixing. A valid comparison keeps focus on the submit button, marks it as used and announces the matching-label count once.
- After comparison, the fields and their heading are hidden. Each wrong option appears once, under Your options, as text with its full misconception label. Start over focuses Your answer.

## Adapt it with your agent

Give your agent this README, the examples and your correct answer. Ask for misconception labels and plausible wrong options to review. Keep feedback authored in `strings.js`. Check labels against real learner errors. If you change the content contract, run logic, schema, type, budget and browser checks.

## Related patterns

- [Spot the misconception](../misconception/README.md)
- [Check your own answer](../self-check/README.md)

## Help improve this pattern

Tried it with learners? [Tell me what happened](https://github.com/Praxity/learning-patterns/issues/new?template=pattern-feedback.yml&pattern=Write%20the%20wrong%20options). You can also [suggest a change to this page](https://github.com/Praxity/learning-patterns/edit/main/patterns/write-distractors/README.md).

## Licence

[MIT](../../LICENSE). Keep the licence notice with copied code.
