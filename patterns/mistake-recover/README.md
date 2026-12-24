---
title: Make a mistake and recover
title_fr: Faire une erreur et la rattraper
summary: Approve or hold a request in a practice system, see what an approval costs, and take the steps that undo it.
section: simulation
ai: no
offline: yes
learners: not tried
---
# Make a mistake and recover

Decide a request in a practice system. Approving it changes its status line to state the cost, and the learner chooses the steps that undo it. A learner who holds it recovers a payment a colleague approved instead, so everyone practises recovery once.

## Use it when

- A process has a check people skip under pressure.
- Learners should see what a mistake costs, and practise undoing it, before they meet it for real.
- The steps after an error matter as much as avoiding it: stopping the harm, fixing the cause and recording what happened.

## Avoid it when

- When the course has not yet taught the check, teach it first. This card states the rule in its context but does not explain it.
- When learners need to judge whether a case has a fault at all, use a sorting or decision activity first. This pattern starts from a case that has one.
- When the goal is one fixed procedure with nothing to adapt, direct instruction may teach it with less time and effort. The meta-analysis below found error-based training most useful for transfer to new problems.

## Before you use it

Tell learners before the card that mistakes are expected and are part of the practice. Error management training pairs exploration with that kind of instruction, and the meta-analysis below found the instruction effective. The card itself only says that no real money moves.

Write a request and a colleague's payment. Give the request a fault a careful person could still miss, such as a bank account on the request ending 1190 and one on file ending 1910, so approving it is an honest mistake. Give the colleague's payment a different fault. Put the rule the checks apply in the context, in the record's own words, so a learner can decide from the card alone.

For each one, write the status lines: after Hold (the request only), after Approve, after recovery when the stopping step was chosen, and after recovery when it was missed. The line after Approve states the cost.

Write three to five recovery steps for each, with a reason for every step. Exactly one correct step stops the harm. Make each incorrect step one a rushed person would take, and vary where it sits in each list. The request needs a fault, because the card treats approving it as the mistake. Give learners requests that pass every check in another activity.

## How it works

1. The learner reads the request and selects Approve or Hold.
2. Approve changes the status line to state the cost. The learner ticks the recovery steps they would take and selects "Check my steps". Each chosen step is marked "Correct" or "Incorrect" and shows its reason. The status line changes again: cancelled when they chose the stopping step, still approved when they did not.
3. If the payment is still approved, the ticks stay, and the learner changes their steps and checks one more time. After the last check, each correct step they left out is marked "Correct answer" with its reason.
4. Hold changes the status line to say why the payment waits. A payment a colleague approved appears below, already approved, and the learner recovers it the same way.
5. One sentence says how it went, for example "You approved the request, then stopped it before it went through." "Start over" clears everything.

Nothing is scored.

## Evidence

Training that lets people make errors and learn from them beat error-avoidant training on later tasks. A meta-analysis of 24 studies with 2,183 participants compared error management training with step-by-step training that steers learners away from errors, and with exploration that does not encourage errors. Error management training did better on average (d = 0.44). The gain showed after training (d = 0.56) and was largest on tasks unlike the training tasks (d = 0.80). During training it showed no advantage. Both parts of the method, active exploration and explicit encouragement to make errors, were effective ([Keith and Frese, 2008](https://doi.org/10.1037/0021-9010.93.1.59)).

The authors limit these findings. Twenty-one of the 24 studies taught software skills, and the other three used decision tasks on a computer. No study measured performance on the job. They also describe a study in which firefighters who studied other people's errors in incident stories were better at finding problems in new scenarios than trainees who studied success stories. That study used a different method and was left out of the meta-analysis, but it is the closest evidence for the colleague's payment here.

This pattern is a short, scripted case, not exploratory training. It allows one error rather than encouraging errors. This pattern has not been tried with learners.

## Accessibility

Follows the shared baseline in the root README.

Without JavaScript, learners see the request and its record, followed by two closed disclosures: what approving does, and every recovery step marked "Correct" or "Incorrect" with its reason. The colleague's payment is left out, since every reader can study the request's recovery.

## Content fields

Authors write plain text. Rendering escapes HTML characters. Keep English and Canadian French examples together, with the same step ids, correct steps and stopping steps.

| Field | Meaning |
| --- | --- |
| `title` | Card heading that names the task, at most 120 characters. |
| `context` | The learner's role and the rule the checks apply, at most 400 characters. |
| `request` | The payment request the learner approves or holds. |
| `request.title`, `colleague.title` | Heading for the payment, at most 120 characters. |
| `request.summary`, `colleague.summary` | Who is paid and how much, at most 300 characters. The colleague's summary also says who the colleague is and that the learner may act. |
| `request.checks`, `colleague.checks` | Two to four lines of the record, each a `label` of at most 60 characters and a `value` of at most 200. |
| `request.held` | Status line after Hold, at most 300 characters. |
| `request.approved`, `colleague.approved` | Status line after Approve, stating the cost, at most 300 characters. For the colleague this is the line the payment opens with. |
| `request.stopped`, `colleague.stopped` | Status line after recovery when the stopping step was chosen, at most 300 characters. |
| `request.notStopped`, `colleague.notStopped` | Status line after recovery when the stopping step was missed, at most 300 characters. |
| `request.steps`, `colleague.steps` | Three to five recovery steps. |
| `steps[].id` | Unique id using letters, digits, underscores or hyphens. |
| `steps[].text` | The step, at most 200 characters. |
| `steps[].correct` | `true` for a step to take, `false` for one not to. Each list needs at least one of each. |
| `steps[].stops` | `true` on exactly one correct step: the one that stops the harm, which changes the status line. |
| `steps[].feedback` | Why, at most 300 characters. Write it so it reads right whether the step was chosen or missed. Don't name the step with `stops` in another step's reason, because learners read those reasons before their second check. |
| `colleague.name` | The colleague's name, used in the closing sentence, at most 60 characters. |

The strings in `strings.js` speak of requests and payments. Change them along with the content for another kind of approval.

`validateContent` rejects unknown fields, blank strings, duplicate step ids, a list without exactly one stopping step, a stopping step that is not correct, and a list whose steps are all correct or all incorrect. The last three are the schema's `x-oneStoppingStep` annotation, which ordinary JSON Schema tools do not check.

## Logic

`logic.js`, `strings.js` and the schema contain no DOM code. Hosts can build their own interface.

| Export | Returns |
| --- | --- |
| `validateContent(content)` | Nothing. Throws an `Error` naming the first bad field. |
| `start()` | A new state, `{ decision: null, steps: [null, null] }`. |
| `progress(content, state)` | `{ stage, item, statuses }`. `stage` is `'decide'`, `'recover'` or `'done'`. It stays `'recover'` after a first check that missed the stopping step, with the status `'notStopped'`. `item` is the open payment: `0` for the request, `1` for the colleague's payment, or `null` when done. `statuses` gives each payment's status line as `'pending'`, `'held'`, `'approved'`, `'stopped'`, `'notStopped'`, or `null` while it is not on screen. |
| `decide(content, state, decision)` | A new state with `'approve'` or `'hold'` on the request. Throws once the request is decided. |
| `recover(content, state, item, ids)` | A new state with those recovery steps checked on the open payment. A second check goes in `again`. Throws when it is not open, or when the ids are empty, repeated or unknown. |
| `validateState(content, value)` | A copied state, or `null` when the learner's own steps could not have produced the value. |
| `summarize(content, state, strings)` | The closing sentence. Throws before the last payment is settled. |
| `format(template, values)` | Placeholder substitution that keeps inserted text literal. |

Optional host `state: { read, write }` stores `{ decision, steps, again }`: the decision on the request, the step ids in the first check of the request and of the colleague's payment, or `null` where none were checked, and the ids in the second check. `again` is absent until there is one, so values saved by earlier versions still open. A saved first check that missed the stopping step opens with its ticks and one more check. Each decision, each check and "Start over" write it. Ticked steps that have not been checked stay in memory. Invalid saved values are ignored. A valid value restores the card where the learner left it, without an announcement or a focus move. Without an adapter, progress lasts for the mounted instance.

Repeated `enhance` calls return the same instance. `destroy()` removes listeners, clears progress and restores the no-JavaScript view without rebuilding the DOM.

## Use it

Copy `patterns/mistake-recover/` and `lib/`, keeping their relative paths. Link `lib/base.css`, then `patterns/mistake-recover/pattern.css`. Use a unique id prefix per instance.

```js
import { render } from './patterns/mistake-recover/render.js';
import { enhance } from './patterns/mistake-recover/enhance.js';
import { strings } from './patterns/mistake-recover/strings.js';
import content from './patterns/mistake-recover/examples/en.json' with { type: 'json' };

document.querySelector('main').innerHTML = render(content, strings.en, { id: 'payments', lang: 'en' });
const instance = enhance(document.querySelector('[data-lp-pattern="mistake-recover"]'), { content, strings: strings.en });
```

### Accessibility details

- Each payment is a section named by its heading. Its record is a description list, one check per line.
- Approve and Hold have the same secondary style, so neither looks like the expected answer.
- After Approve or Hold, the two buttons go and focus moves to the payment's status line, which starts with "Status:". A screen reader reads that one line, not the whole record. Reading on reaches the recovery steps or the colleague's payment.
- After "Check my steps", focus moves to the same status line, which now says whether the payment was cancelled or is still approved. The marked steps follow in reading order, each with its mark word and reason. The steps lock unless there is one more check. When there is, "Change your steps, then check them one more time." shows above the button and describes it. The status line repeats it as visually hidden text, so a screen reader says the payment's status and then the instruction. Checking the same steps again moves focus back to the status line and doesn't use up the second check.
- After Hold, the colleague's payment appears below without scrolling, so the status line stays in view. After a check, the status line and the marked steps stay in view.
- When the card ends, focus moves to the status line, which repeats the closing sentence as visually hidden text, so a screen reader says both. These messages don't go to the status region, because VoiceOver drops the status line when an announcement arrives as focus moves.
- Checking with no step ticked shows "Choose at least one step first." in the group, links it as part of the group's description and focuses the first step.
- "Start over" focuses Approve on the request and announces "Answers cleared."
- Marks use "Correct", "Incorrect", or "Correct answer" on a correct step the learner left out.

## Adapt it with your agent

> Adapt the mistake-recover examples to [process] for [audience]. Keep the content fields. Write a context that states the rule the checks apply, in the record's words. Write a request with one fault a careful person could still miss. Write a colleague's payment with a different fault and a summary that says who the colleague is and that the learner may act. For each, write the status lines after Hold (the request only), after Approve with the cost, and after recovery with and without the stopping step. Write three to five recovery steps with a reason each, exactly one correct step that stops the harm, and incorrect steps a rushed person would take, placed differently in each list. Write English and Québec French together, using vous, with the same step ids. Preserve Hold opening the colleague's payment, a second check only when the stopping step was missed, the no-JavaScript disclosures, the focus on the status line, one status region, saved state and CSS tokens. Update examples and tests. Show both languages for review.

## Related patterns

- [Scenario talk-through](../conversation/README.md) branches on the learner's replies. Nothing the learner does there persists in a record, and nothing is repaired.
- [Hint ladder](../hint-ladder/README.md) takes help away across two questions on the same rule. A wrong answer there costs nothing.
- [Change one detail](../change-one-detail/README.md) asks for a second decision on a changed case. This pattern asks the learner to undo the first decision.
- [Build an if-then plan](../if-then-plan/README.md) can follow this card, with a plan for the check people skip.

## Help improve this pattern

Tried it with learners? [Tell me what happened](https://github.com/Praxity/learning-patterns/issues/new?template=pattern-feedback.yml&pattern=Make%20a%20mistake%20and%20recover). You can also [suggest a change to this page](https://github.com/Praxity/learning-patterns/edit/main/patterns/mistake-recover/README.md).

## Licence

MIT. Keep the [licence notice](../../LICENSE) with copied code.
