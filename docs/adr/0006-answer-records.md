# 0006: Answer records

## Status

Accepted by the owner, 2026-12-23. Built for Estimate magnitude and Hint ladder.

## Context

A host that reports results needs to know what a learner answered. Each host would otherwise work it out from a pattern's saved state or its `enhance.js`.

## Decision

- `patterns/<name>/record.js` compares two saved states and returns the learner's new answers. `enhance.js` does not change and never loads it, because every pattern already writes its state when the learner acts. A pattern can therefore only record what it saves. Something kept out of the saved state, such as how sure a learner was, cannot be recorded by accident.
- There is one event, `answered`. `item` names the question, `response` is the option ID or range, and `correct` is true, false, or null when nothing marks the answer, as with a rating. `try` is the number of the try, and `help` is the number of hints opened before it.
- A right answer after hints is right. A host shows it with its hint count, as in "Correct, 2 hints" (owner, 2026-12-23).
- Opening a hint, finishing and starting over are not reported, because no host stores them (owner, 2026-12-23). A learner who opens every hint and leaves therefore looks like one who never tried.
- `try` and `help` begin again when the learner starts over, who may have seen the answer by then. They also begin again when the saved work is lost. A host that wants the first answer keeps the first event for each question. A later event with `try` 1 for the same question comes after a restart.
- `lib/record.js` wraps the host's state adapter. It reports to a function the host supplies, and does nothing if the host doesn't use it. It runs in the page, as the learner acts. A server that compares saved work instead can miss an answer when two saves are combined. Each `read()` is a new starting point, because a pattern reads once when it is mounted. Restoring saved work therefore reports nothing, so a host that must not lose an answer queues the events itself. The answer is still reported when saving fails.
- Another pattern gets a `record.js` when the course runtime can store that pattern's answers, not before (owner, 2026-12-23).

A file that described each pattern's states and controls was built and removed (owner, 2026-12-23). In a small trial, an agent without it found the same planted faults as an agent with it, and each file had to change with its pattern.

## Consequences

A pattern that changes its saved shape changes `record.js` in the same commit. `tests/record.test.js` checks the events for each pattern that has one.
