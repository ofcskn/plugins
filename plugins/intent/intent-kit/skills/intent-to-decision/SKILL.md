---
name: intent-to-decision
description: Turn an intent into a decision record, setting out the decision to make, the criteria weighted by the intent's priorities, real options including doing nothing, the evidence-based trade-offs, a recommendation with confidence, reversibility, and what would change the call. Use when choosing between options, vendors, tools, architectures, strategies or plans, writing an ADR or decision memo, or when a team keeps arguing about options without agreed criteria.
license: MIT
metadata:
  author: ofcskn
  group: intent
  version: "1.0.0"
---

# Intent to decision

> **Intent principle.** Intent prompting (often called intent engineering) means telling an AI not just what to produce, but why you want it and what decision, action, or outcome it needs to support. A prompt is only a projection of your goal: stating the real objective up front stops the model from guessing or giving generic filler.

A decision is good relative to an intent: the same options rank differently under different goals. This skill derives the criteria from the intent first and only then compares the options. That ordering prevents the criteria from being chosen to fit a preferred answer.

## Start from the intent

If no intent brief exists, write one first (see `intent-to-brief`). The decision needs the outcome, the ranked priorities, the constraints (hard limits disqualify options) and the deadline.

## Procedure

1. **Frame the decision.** State it as one question ("Which payment provider do we launch with in Q3?"), and say who decides and by when.
2. **Fix the criteria before looking at the options.** Turn the priorities into weighted criteria, and the constraints into must-pass filters.
3. **Generate real options.** Include at least three where possible, always include "do nothing" or "delay", and include a hybrid where one makes sense. Bring each option to its strongest form before comparing it.
4. **Filter the options by the hard constraints.** Record the reason each option was eliminated.
5. **Score the options with evidence.** For each score on each criterion, cite the evidence (see `intent-to-evidence`) and its confidence. Mark the scores that rest on assumptions.
6. **Look beyond the score.** Name the second-order effects, the risks, the cost of reversing the decision and the option value that would be lost.
7. **Classify the reversibility.** A reversible decision should be made fast and adjusted later. A one-way-door decision deserves more evidence and wider review.
8. **Recommend, with a confidence level and the cruxes.** Name the one or two facts that, if they turned out differently, would change the recommendation.
9. **Plan the review.** Set a date or trigger for revisiting the decision, and state the signal that would show it was wrong.

## Output

```markdown
## Decision: <question>

**Decider:** <who> · **By:** <date> · **Reversibility:** <two-way | one-way>
**Intent:** <outcome and why>

### Criteria
| Criterion | Weight | From priority |
**Must pass:** <hard constraints>

### Options
| Option | Passes constraints? | <criterion 1> | <criterion 2> | ... | Weighted | Key evidence |
|--------|---------------------|---------------|---------------|-----|----------|--------------|
| Do nothing | ... |

### Recommendation
<option>, confidence <low/medium/high>.
**Cruxes:** <fact that would change it>
**Risks and mitigations:** ...
**Review:** <date or trigger; signal that it was wrong>
```

## Quality checks

- Were the criteria fixed before the options were scored?
- Is "do nothing" a real, costed option?
- Does every score cite evidence or carry an assumption label?
- Is the recommendation's confidence consistent with the evidence behind it?

## Anti-patterns

- Choosing first and building the criteria matrix afterwards.
- A straw-man alternative set up to make the favourite win.
- False precision (a score of 7.83) built on guesses.
- No review trigger, so a bad decision is never revisited.
