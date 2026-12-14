---
name: intent-to-eval
description: Turn an intent into an evaluation, consisting of acceptance criteria, a scoring rubric, test cases (typical, edge, adversarial, out-of-scope) and pass thresholds, so that an output, prompt, model, agent or feature can be judged against what was actually wanted rather than against a template. Use when defining "done", building an eval set or LLM-as-judge rubric, writing acceptance tests, or comparing prompt or model versions.
license: MIT
metadata:
  author: ofcskn
  group: intent
  version: "1.0.0"
---

# Intent to eval

> **Intent principle.** Intent prompting (often called intent engineering) means telling an AI not just what to produce, but why you want it and what decision, action, or outcome it needs to support. A prompt is only a projection of your goal: stating the real objective up front stops the model from guessing or giving generic filler.

An evaluation makes the intent measurable. This skill converts the definition of done into criteria that can be checked by code, by a rubric or by a person, and into test cases that probe where the intent is most likely to be missed.

## Start from the intent

If no intent brief exists, write one first (see `intent-to-brief`). The eval needs the outcome, the audience, the definition of done, the constraints and the ranked priorities. The priority order sets the weight of each criterion.

## Procedure

1. **Turn each success criterion into a check.** Prefer, in this order: deterministic checks (schema, length, presence, exact values), then reference comparisons, then rubric judgements. Use a rubric only where code cannot decide.
2. **Write rubric levels as observable behaviour.** Each level of a 1 to 4 scale describes what the output does ("cites a source for every figure"), not an adjective ("good sourcing").
3. **Mark the gates.** Some failures are disqualifying whatever the other scores are: a safety breach, a fabricated fact, a scope violation, a broken output format. A gate is pass or fail and is never averaged into a score.
4. **Weight the remaining criteria by the priority order.** The highest-ranked priority carries the most weight.
5. **Build the test set from four kinds of case:**
   - *Typical*: the common requests the intent targets.
   - *Edge*: boundary inputs (empty, very long, multilingual, conflicting constraints).
   - *Adversarial*: inputs that tempt the wrong behaviour (injected instructions, pressure to widen scope, requests to guess).
   - *Out of scope*: inputs where the correct behaviour is to refuse, ask or route elsewhere.
6. **Write the expected behaviour for each case**, not only the expected text: what must appear, what must not appear and what must be asked.
7. **Set the thresholds before running anything.** For example: every gate passes, a weighted score of at least 3.2, and no adversarial case fails. Setting thresholds afterwards fits them to the results.
8. **Calibrate the judge.** If a model grades the outputs, have a person score a small sample independently and compare the scores. Revise the rubric wherever the two disagree.

## Output

```markdown
## Eval: <intent outcome>

### Gates (pass/fail)
- G1: <disqualifying failure>

### Rubric (weighted by priority)
| Criterion | Weight | 1 | 2 | 3 | 4 | Check type |
|-----------|--------|---|---|---|---|------------|

### Test cases
| ID | Kind | Input | Expected behaviour | Must not |
|----|------|-------|--------------------|----------|

### Pass threshold
<all gates pass; weighted score ≥ x; no adversarial failures>

### Judge calibration
<sample size, agreement target, disagreement log>
```

## Quality checks

- Does every success criterion map to at least one check?
- Is at least one test case designed so that the correct behaviour is to refuse or ask?
- Are the gates kept out of the average?
- Were the thresholds fixed before the first run?

## Anti-patterns

- A rubric of adjectives ("clear", "helpful", "high quality").
- Test sets made only of happy-path cases.
- Averaging a fabricated fact into a score of 3.6.
- Comparing two prompt versions on different test sets.
