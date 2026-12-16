# Worked example: intent-to-metrics

An invented subject: a synthetic note-taking app, "Notely", that adds a weekly summary email so that new users come back in their second week.

```markdown
## Metrics: New users return in week 2 because the weekly summary shows them something worth reading

### Primary
- **Week-2 return rate**: numerator = users with at least one session between day 8 and day 14 after signup; denominator = users who signed up in the cohort week and created at least one note; population = new accounts on the free plan, excluding internal test accounts; window = signup cohort of a calendar week, measured 14 days after each signup; time zone = UTC; unit = percent of users, deduplicated by account ID · Source: product analytics session events · Baseline: 31% ± 2 points (8 cohort weeks before launch) · Target: 36% by the cohort of 2027-03-01
- Why it reflects the intent: it counts a return visit by someone who already created a note, which is the behaviour the summary email is meant to cause. It does not count email opens.

### Leading indicators
| Name | Definition | Source | Expected lead time |
|------|------------|--------|--------------------|
| Summary click-through | Users who click a link in the summary email ÷ users who were sent one, per cohort week, UTC | Email click log | 1 to 3 days after sending |
| Second note created | Users who create a second note within 7 days of signup ÷ cohort users with a first note | Product analytics | 7 days |

### Guardrails (must not degrade)
| Name | Definition | Threshold | From non-goal / priority |
|------|------------|-----------|--------------------------|
| Unsubscribe rate | Users who unsubscribe from any email within 14 days ÷ users sent a summary | At most 1.5% | Non-goal: no more email pressure on users |
| Support contacts | Support tickets per 1,000 new users in the first 14 days | At most the baseline of 12 | Priority 2: do not raise support load |

### Decision rule
- Met (at least 36% for two consecutive cohort weeks, guardrails held) → keep the summary and plan the next experiment · Missed (below 33%) → remove the summary from the default flow and review the content · Inconclusive (33% to 36%, or a guardrail breached) → extend by two cohort weeks, then decide

### Gaming risks
- Sending a "return" prompt that opens a session without any use (for example an automatic redirect that counts as a session) → count only sessions with at least one note viewed or edited
```
