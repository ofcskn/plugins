---
name: intent-to-metrics
description: Translate an intent into a measurement plan consisting of one primary success metric, its leading indicators, guardrail metrics that must not get worse, exact definitions (event, population, window, time zone, unit), baselines, targets and the data source for each. Use when defining KPIs, OKRs, success metrics, experiment metrics or dashboards, or when a team is measuring activity instead of outcomes.
license: MIT
metadata:
  author: ofcskn
  group: intent
  version: "1.0.0"
---

# Intent to metrics

> **Intent principle.** Intent prompting (often called intent engineering) means telling an AI not just what to produce, but why you want it and what decision, action, or outcome it needs to support. A prompt is only a projection of your goal: stating the real objective up front stops the model from guessing or giving generic filler.

A metric is the intent made countable. When a metric is chosen badly, people optimise the number instead of the outcome. This skill picks metrics that move only when the intended outcome moves, and adds guardrail metrics that catch gaming of the target and unwanted side effects.

## Start from the intent

If no intent brief exists, write one first (see `intent-to-brief`). The metrics need the outcome, the audience (whose behaviour changes), the ranked priorities and the non-goals. Non-goals usually become guardrail metrics.

## Procedure

1. **Pick one primary metric.** It is the measure closest to the outcome that can be observed within the decision timeline. If the outcome itself is slow (annual retention, revenue), choose a validated leading indicator and state why it predicts the outcome.
2. **Define the metric exactly.** Specify the numerator, the denominator, the population, the event definition, the window, the time zone, the currency or unit, deduplication and exclusions. Two people computing it must get the same number.
3. **Add the leading indicators.** Choose 2 or 3 earlier signals on the path to the primary metric, for example activation before retention.
4. **Add the guardrail metrics.** These are measures that must not get worse while the primary metric improves: quality, cost, complaints, churn, latency, fairness. Derive them from the non-goals and the lower priorities.
5. **Name the data source for each metric**, with its attribution model and its known biases. Label modelled or platform-attributed values as estimates.
6. **Set the baseline before the target.** Measure the current value and its normal variation. A target without a baseline is a wish.
7. **Set the target and the decision rule.** State the target, the date, the minimum change that matters, and what will be done if the metric is met, missed or ambiguous.
8. **Anticipate gaming.** For each metric, ask how someone could move it without achieving the intent, and add a guardrail or a definition change that closes that path.

## Output

```markdown
## Metrics: <intent outcome>

### Primary
- **<name>**: <exact definition> · Source: <system> · Baseline: <value ± variation, window> · Target: <value by date>
- Why it reflects the intent: <reasoning>

### Leading indicators
| Name | Definition | Source | Expected lead time |

### Guardrails (must not degrade)
| Name | Definition | Threshold | From non-goal / priority |

### Decision rule
- Met → ... · Missed → ... · Inconclusive → ...

### Gaming risks
- <how the metric could be moved without the outcome> → <countermeasure>
```

## Quality checks

- Is there exactly one primary metric?
- Would two analysts compute the same value from the definition?
- Does every non-goal appear as a guardrail metric, or is it explicitly out of measurement?
- Was the baseline measured, not assumed?

## Anti-patterns

- Activity metrics ("posts published") in place of outcome metrics.
- Ten "primary" metrics, so that none of them decides anything.
- Mixing windows, time zones or currencies inside one ratio.
- Changing the definition after seeing the result.
