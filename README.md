# Learning patterns

Small learning interactions you copy into your own project. MIT.

Each pattern has pure logic, server-rendered HTML, CSS and an optional DOM enhancer. Patterns use ES modules and have no runtime dependencies. They work in your own pages or in Astro at build time. Praxity Studio imports only `logic.js`, `content.schema.json` and `strings.js` and builds its own UI.

Pattern pages will live at [praxity.io/en/patterns/](https://praxity.io/en/patterns/).

## Use a pattern

Follow the copy list in each pattern's README. It includes the pattern folder, shared `lib/` folder and any browser-safe `proxy/logic/` dependencies. Keep their relative paths. Include the pattern's CSS, call `render` on the server, then call `enhance` in the browser. See the pattern's README for the content shape and example.

## Run the demos

With Node 22, run `npm ci` and `npm run demo`, then `node scripts/serve-demo.mjs` and open http://127.0.0.1:4173. Every pattern has an English page, a French page and a page with two copies of the pattern. AI patterns use fixed feedback in this build. To put the pages online with live AI feedback, set up the proxy as [proxy/README.md](proxy/README.md) describes and set your own `name` in `wrangler.jsonc`. Then sign in with `npx wrangler login` and run `npm run preview:deploy`, which builds with `npm run demo:live` and deploys to your Cloudflare account.

## Patterns

| Pattern | What it does |
| --- | --- |
| [Check your own answer](patterns/self-check/README.md) | Write an answer, tick the parts it includes, then see a hint for each part you missed and a model answer. |
| [Draw your guess](patterns/draw-your-guess/README.md) | Set the next few points of a line chart, then see the real line over your guess. |
| [Estimate magnitude](patterns/estimate-magnitude/README.md) | Slide a range until it holds your estimate, then see which answers your ranges caught. |
| [Prolific questions](patterns/prolific-questions/README.md) | Answer a multi-part knowledge check, then take another authored set whenever you want. |
| [Explain what you learned](patterns/explain-back/README.md) | Explain a short lesson, check its three key ideas, then reread the parts to add. |
| [Feedback while you type](patterns/live-feedback/README.md) | Write a classifiable response and see a checklist update when you pause. |
| [Spot the misconception](patterns/misconception/README.md) | Answer a study question, compare an authored refutation or key idea with a model answer. |
| [Scenario talk-through](patterns/conversation/README.md) | Reply to an upset colleague, see how the conversation changes, then reflect on your two moves. |
| ["I don't know" as an answer](patterns/dont-know/README.md) | Multiple choice where "I don't know" scores zero and a wrong answer costs a point, so guesses don't hide gaps. |
| [Answer with confidence](patterns/answer-with-confidence/README.md) | Answer each question as sure or not sure, read feedback for your answer, then see where your certainty and your results disagreed. |
| [Questions inside the reading](patterns/review-prompts/README.md) | Short recall questions between sections of text, each with a next review date. |
| [Printable retrieval sheet](patterns/retrieval-sheet/README.md) | Print questions on the front and answers on the back to test yourself on a chosen date, with no connection needed. |
| [Highlight the key passage](patterns/highlight/README.md) | Mark the parts of a passage that answer a question, or its key ideas, then compare with the author's choices in place. |
| [Your first answer replayed](patterns/first-answer/README.md) | Save an answer at the start of a course and compare it with a new one at the end. |
| [Journal entry with a nudge](patterns/journal/README.md) | Reflect on your week, save your entry and get one optional question or an authored support line. |
| [Instant course lookup](patterns/course-lookup/README.md) | Ask a question to find an authored answer or course section. Save unanswered questions in your tab. |
| [Pre-test to skip sections](patterns/test-out/README.md) | A short placement check marks which sections of a course you can skip; passing an advanced section credits the sections it builds on. |
| [Write the wrong options](patterns/write-distractors/README.md) | Answer a question, write wrong options and the misconception behind each, then compare with the author's. |
| [Split by proportion](patterns/split-by-proportion/README.md) | Split a fixed total across a few options by dragging the dividers on one bar, then compare your split with the real one. |
| [Change one detail](patterns/change-one-detail/README.md) | Decide a case, decide again after one stated detail changes, then see which detail the rule turns on. |
| [Finish a worked example](patterns/finish-worked-example/README.md) | Study one fully worked case, then finish cases that leave more steps to you, until you do the last one alone. |
| [Build an if-then plan](patterns/if-then-plan/README.md) | Choose a moment and an action to build a one-sentence plan, then add it to your calendar. |
| [Give feedback on a colleague's work](patterns/mark-colleague/README.md) | Read a colleague's draft, write them feedback, tick the issues it raised, then read why each one matters. |
| [Hint ladder](patterns/hint-ladder/README.md) | Answer a question with hints that open one at a time and a worked answer that waits for a try, then answer a second question without hints. |
| [Make a mistake and recover](patterns/mistake-recover/README.md) | Approve or hold a request in a practice system, see what an approval costs, and take the steps that undo it. |
| [Which is better, and why](patterns/which-is-better/README.md) | Read two versions of the same work, select the sentence that shows each quality or say neither does, then see the better version annotated. |
| [Sort cases by principle](patterns/sort-by-principle/README.md) | Choose which principle each short case needs, read what decides it, then see which principles you mixed up. |

## Check the skill without AI

If people will have to do a task without AI, check that they can. After they have practised with AI, give them a new case of the same task, with no AI and no hints. Do this however much help the AI gave during practice.

If you need to confirm that people can do the task, use an assessment that has them do it. If learners only need to test their own recall, [Printable retrieval sheet](patterns/retrieval-sheet/README.md) works away from the screen, on a date they choose.

Work done with AI doesn't show what someone can do alone. Results without AI have gone both ways:

- High school students who practised mathematics with a standard AI chatbot got practice grades 48% higher than students who had no AI. On a later exam without AI, their grades were 17% lower ([Bastani and colleagues, 2025](https://doi.org/10.1073/pnas.2422633122)).
- In a trial at 19 universities, students whose instructors designed AI activities for their own courses did better on supervised exams without AI ([Li and colleagues, 2026](https://arxiv.org/abs/2611.19099)).
- Patent lawyers who were given an AI drafting tool for three months then did better at marking up an application without AI than lawyers who weren't. The gain was among senior lawyers. Junior lawyers showed no average gain, and more of them did poorly ([Autor and colleagues, 2026](https://www.nber.org/papers/w35720)).

The last two have not been peer reviewed. Your learners may not be like any of these groups, so test your own.

## Components

Components are the small parts patterns are built from. Use one to build your own activity or course page in the same look. Each folder under `components/` has an English and a French example page that works without JavaScript, and a README that says what to copy. Components hold no grading, scoring or saving.

| Component | What it is |
| --- | --- |
| [Choice option and answer mark](components/choice/README.md) | Full-width answer rows for one answer or several, and the mark a row gets after the learner checks. |
| [Labelled text response](components/text-response/README.md) | A text box with a visible label, an optional hint and an error message linked to the box. |
| [Buttons and action row](components/buttons/README.md) | One primary button, secondary and quiet buttons, and the row that holds them and wraps on narrow screens. |
| [Feedback, status and notice](components/feedback/README.md) | Result lines with an icon and a word, error and notice text, and the hidden status region that announces each message once. |
| [Progress line](components/progress/README.md) | Text that tells learners where they are, such as Question 2 of 5, with a decorative bar under it. |

## Look and theme tokens

`lib/base.css` gives every pattern the same look: one card per activity, quiet sections inside it, keyed choice rows, and status shown by an icon and a word as well as colour. Link it before a pattern's own CSS. To restyle, override these custom properties on `.lp` or any ancestor. Sizes in `rem` follow the browser's text size, so they assume the page doesn't set its own root font size.

| Token | Default | Use |
| --- | --- | --- |
| `--lp-paper`, `--lp-paper-2` | `#fff`, `#f7f8fa` | Card; quiet panels and read-only fields |
| `--lp-ink`, `--lp-ink-2` | `#16181d`, `#555c67` | Text and secondary text |
| `--lp-line` | `#868d98` | Control borders (3:1 or more) |
| `--lp-line-mid`, `--lp-rule` | `#d5d9df`, `#e6e8ec` | Choice rows; card border and section rules |
| `--lp-accent`, `--lp-accent-ink`, `--lp-accent-soft` | `#2c55c9`, `#1c3c94`, `#eef2fd` | Primary button, selection and focus; text on tints; selection tint |
| `--lp-on-accent` | `#fff` | Text on the accent |
| `--lp-success-ink`, `--lp-success-soft` | `#12704f`, `#e6f4ee` | Correct and included |
| `--lp-error-ink`, `--lp-error-soft` | `#b42318`, `#fdeceb` | Wrong answers and errors |
| `--lp-warning-ink`, `--lp-warning-soft` | `#a24a07`, `#fdf1e4` | Missed or to add |
| `--lp-focus` | the accent | Focus ring |
| `--lp-font-body`, `--lp-font-heading` | Source Sans 3, then system sans | All text |
| `--lp-type-small`, `--lp-type-body`, `--lp-type-h3` | 16, 17 and 21 px | Type sizes |
| `--lp-radius-box`, `--lp-radius-control` | 16 and 10 px | Corners |
| `--lp-shadow` | a soft two-layer shadow | Cards only |

When re-theming `--lp-accent`, keep `--lp-focus` at a contrast ratio of at least 3:1 against `--lp-paper`. Set `--lp-focus` separately if needed.

Fonts are not bundled. Load Source Sans 3 yourself, or set the font tokens to your own.

## Accessibility baseline

My accessibility target is WCAG 2.2 AA and EN 301 549.

Every pattern follows this shared baseline. The [browser tests](tests/browser/) run in Chromium, WebKit and Firefox, as set in the [Playwright configuration](playwright.config.js).

- Automated axe checks cover WCAG 2.2 AA rules, including the WCAG 2.0 and 2.1 rules, at the interaction's tested stages.
- Keyboard journeys check the learner's steps, errors and focus.
- One empty status region is present at load. Each result is announced once through that region or a prescribed focus move; tests check status updates and focus without duplicate speech.
- Layout checks use 320 CSS pixels, equivalent to reflow at 400% zoom from a 1280-pixel viewport. They apply WCAG 1.4.12 text spacing and check for overflow and clipped text.
- Forced-colour checks in Chromium check visible controls, marks and keyboard focus.
- Shared styles remove transitions and animations under reduced motion. Patterns with scripted view changes also check that setting.
- Every pattern has a working version without JavaScript. Its README describes which steps remain available.
- English and French content, labels and feedback have checks in both languages.

Automated checks cover only part of accessibility. I tested the patterns with NVDA in Chrome and Firefox and VoiceOver in Safari on macOS, using prepared model answers for AI patterns. Test your adapted content with the screen readers and browsers your learners use.

## Licence

[MIT](LICENSE). Keep the licence notice with copied code.
