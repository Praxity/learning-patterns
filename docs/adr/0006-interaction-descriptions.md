# 0006: Interaction descriptions and records

## Status

Proposed. Built for Estimate magnitude and Hint ladder only.

## Context

An author's agent, a browser test, a page that shows each state and a host that reports results all need to know the same things about a pattern: its states, what a learner can do in each, and what happened. Each would otherwise work it out from `enhance.js`.

## Decision

- `patterns/<name>/interaction.json` lists the states, the controls a learner can use in each, every outcome of using them, and one saved state per state for the example content. Controls are named by their role and a key in `strings.js`, so the file holds no wording and serves both languages.
- `when` is a sentence for people and agents. It is not a condition language, and nothing evaluates it. `to`, `shows` and `records` are checked by `tests/browser/interaction.spec.js`, which finds controls by role and name, presses keys and fails when a listed outcome never happens or an unlisted one does.
- `patterns/<name>/record.js` compares two saved states and returns what the learner did. `enhance.js` does not change and never loads it, because every pattern already writes its state when the learner acts. A pattern can therefore only record what it saves. Something kept out of the saved state, such as how sure a learner was, cannot be recorded by accident.
- There is one event, `answered`. It carries the number of the try and the number of hints opened before it, because a right answer after hints is weaker evidence than one without. Opening a hint, finishing and starting over are not reported: no host stores them. A host that wants a learner's first unaided answer keeps the first event it receives for each question.
- `lib/record.js` wraps the host's state adapter. It reports to a function the host supplies, and does nothing if the host doesn't use it. Restoring saved work reports nothing. The answer is still reported when saving fails.
- `scripts/describe.mjs` joins the interaction, the content schema, the README's writing guidance and the example into one document per language. It adds no facts of its own except how each kind of control is operated and what each event means.

## Consequences

A pattern that changes its controls, states or saved shape changes `interaction.json` in the same commit, or the browser test fails. The test does not judge whether an answer is marked correctly; each pattern's own tests do.
