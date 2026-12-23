# 0006: Interaction descriptions and records

## Status

Proposed. Built for Estimate magnitude and Hint ladder only.

## Context

An author's agent, a browser test, a page that shows each state and a host that reports results all need to know the same things about a pattern: its states, what a learner can do in each, and what happened. Each would otherwise work it out from `enhance.js`.

## Decision

- `patterns/<name>/interaction.json` lists the states, the controls a learner can use in each, every outcome of using them, and one saved state per state for the example content. Controls are named by their role and a key in `strings.js`, so the file holds no wording and serves both languages.
- `when` is a sentence for people and agents. It is not a condition language. `tests/browser/interaction-paths.js` holds one keyboard path per pattern that sets up each `when` in turn. `tests/browser/interaction.spec.js` follows it, finds controls by role and name, and fails when the page does not go to the listed state, show the listed text or record the listed answer. A unit test fails when a path misses an outcome.
- `patterns/<name>/record.js` compares two saved states and returns what the learner did. `enhance.js` does not change and never loads it, because every pattern already writes its state when the learner acts. A pattern can therefore only record what it saves. Something kept out of the saved state, such as how sure a learner was, cannot be recorded by accident.
- There is one event, `answered`. It carries the number of the try and the number of hints opened before it, because a right answer after hints is weaker evidence than one without. Opening a hint, finishing and starting over are not reported: no host stores them. Both counts go back when the learner starts over, who may have seen the answer by then. A host that wants the first answer keeps the first event for each question. A later event with `try` 1 for the same question comes after starting over.
- `lib/record.js` wraps the host's state adapter. It reports to a function the host supplies, and does nothing if the host doesn't use it. It runs in the page, as the learner acts. A server that compares saved work instead can miss an answer when two saves are combined. Restoring saved work reports nothing, so a host that must not lose an answer queues the events itself. The answer is still reported when saving fails.
- `scripts/describe.mjs` joins the interaction, the content schema, the README's writing guidance and the example into one document per language. It adds no facts of its own except how each kind of control is operated and what each event means.

## Consequences

`record.js` does not read `interaction.json`. A pattern can have either without the other.

A pattern that changes its controls, states or saved shape changes `interaction.json` in the same commit, or the browser test fails. The test does not judge whether an answer is marked correctly; each pattern's own tests do.
