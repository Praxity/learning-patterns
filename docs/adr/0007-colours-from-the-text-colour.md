# 0007: Colours that follow the author's text colour

## Status

Proposed. The rule is the owner's, 2026-12-22.

## Context

An author who sets a text colour expects the quieter text and the control borders to follow it. Praxity Studio and these patterns both need the same result, and each had its own contrast arithmetic.

## Decision

`tintFromText` in `lib/theme.js` owns the rule. Secondary text mixes 73% of the text colour with the page colour, and control borders mix 52%. Those shares come from the default palette, so the default text colour gives almost the default result. Secondary text needs 4.5:1 and borders need 3:1 against the page and every other surface they sit on. Each falls back to the current palette colour on its own when it misses.

Hosts call it when they build a theme and write the result into `--lp-ink-2` and `--lp-line`. No pattern loads it.

## Consequences

A host that changes the shares or the limits changes them here.
