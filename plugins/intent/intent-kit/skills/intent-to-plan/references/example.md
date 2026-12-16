# Worked example: intent-to-plan

An invented subject: moving a small synthetic service, "Ledgerlet", from a nightly batch job to an hourly one, so that the finance team sees data less than 90 minutes old.

```markdown
## Plan: Finance sees Ledgerlet totals that are less than 90 minutes old

**Definition of done:** 1. The hourly job runs for 7 days in staging with no failed run. 2. The newest total in the dashboard is never older than 90 minutes during those days. 3. The nightly job is disabled only after the finance lead confirms the dashboard figures.
**Constraints:** two weeks, one engineer, no change to the data model, production changes only in the Tuesday window.
**Current state:** the nightly job takes about 25 minutes (measured on the last 5 runs); it holds a table lock; the dashboard reads the totals table directly.

| # | Milestone (verifiable state) | Serves | Steps | Owner | Depends on | Verified by |
|---|------------------------------|--------|-------|-------|------------|-------------|
| M1 | A staging run shows whether the table lock blocks dashboard reads | DoD 2 | Run the job during a scripted read loop | Engineer | - | Read latency log, reviewed by a second person |
| M2 | The job completes in under 10 minutes in staging, or the lock is removed | DoD 1 | Batch the writes or switch to an incremental update | Engineer | M1 | Five timed staging runs |
| M3 | The hourly schedule has run in staging for 7 days | DoD 1, 2 | Enable the schedule and alert on failure | Engineer | M2 | Run history with no failed run; freshness check each day |
| M4 | The finance lead has confirmed the dashboard figures | DoD 3 | Compare 3 days of nightly and hourly totals | Finance lead | M3 | Written confirmation |

### Checkpoints
- After M1: if the lock blocks reads for more than 5 seconds, continue to M2 with the lock removal; otherwise adjust the scope of M2 to speed only.
- Before the production change (after M3): confirm the Tuesday window and the rollback to the nightly job; stop if either is missing.

### Stop and escalate if
- A staging run produces totals that differ from the nightly totals → engineer's manager, with both result sets and the run IDs.
- Three runs in a row take more than 20 minutes → finance lead, with the timings and the 90-minute target at risk.

### Risks
| Risk | Likelihood | Impact | Response |
|------|------------|--------|----------|
| Hourly runs overlap with a slow run | Medium | Duplicate or stale totals | Reduce: skip a run while the previous one is active; alert |
| Staging data is smaller than production | High | Timings do not carry over | Detect early: scale the staging data to the production size before M2 |

### Not in this plan (non-goals)
- Changing the data model or the dashboard design.
- Moving to streaming updates.
```
