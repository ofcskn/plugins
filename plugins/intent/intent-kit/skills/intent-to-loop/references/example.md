# Worked example: intent-to-loop

An invented subject: the Moth Lane volunteer notice. The organiser wants a notice that fits a 150-word board slot and tells volunteers how to sign up, so that 12 people sign up for the May clean-up.

````markdown
## Loop: A notice of at most 150 words that gives a sign-up route, so 12 volunteers sign up for the May clean-up

| Field | Value |
|-------|-------|
| Intent | Get 12 volunteers for the May clean-up; the notice is the only channel |
| Done test | Word count is 150 or fewer, date, time, place and sign-up route are all present; checked by a second person against the four-item list |
| Pattern | refine |
| One iteration | Reads the current draft and the unmet items; changes one thing (add the sign-up route, or cut words); writes the new draft and the item list |
| Progress measure | Number of unmet items falls; stall after 2 rounds without it |
| Limits | 4 rounds; 30 minutes; authorised by the organiser |
| State carried over | Best draft, list of changes already tried, round count |
| Side effects | Local drafts only; posting the notice is gated outside the loop |
| Escalate to | The organiser; the report holds the best draft, the unmet items and one question |

```mermaid
%% intent-loop
flowchart TD
  accTitle: Notice refine loop
  accDescr: Revise the notice one change at a time and stop on success, stall, limit or escalation.
  start(["Intent: Notice under 150 words with a sign-up route"]) --> step["Draft or revise: change one thing"]
  step --> count["Round plus one"]
  count --> check{"All four items present and 150 words or fewer?"}
  check -->|"yes"| done(["Stop: done, hand the draft to the organiser"])
  check -->|"no"| better{"Fewer unmet items than last round?"}
  better -->|"no, 2 rounds in a row"| stalled(["Stop: stalled, escalate with the best draft and unmet items"])
  better -->|"yes"| limit{"Round 4 reached or time spent?"}
  limit -->|"yes"| out(["Stop: limit reached, report the best draft"])
  limit -->|"no"| step
```

### Stop conditions
| Stop | Trigger | Reports |
|------|---------|---------|
| Done | All four items present, 150 words or fewer | The draft and the checklist result |
| Stalled | Unmet items did not fall for 2 rounds | Best draft, changes tried |
| Limit | Round 4 reached or 30 minutes spent | Best draft, items still unmet |
| Escalation | The sign-up route is unknown | The question: where do volunteers sign up? |

### Dry run
| Iteration | State in | Action | Check result | Progress? | Decision |
|-----------|----------|--------|--------------|-----------|----------|
| 1 | Draft of 170 words, no sign-up route | Add the sign-up line | 2 unmet (length, route unclear) | yes (3 to 2) | continue |
| 2 | 2 unmet | Cut 25 words | 0 unmet, 141 words | yes | done |
| Stall case | 2 unmet | Reword the same sentence twice | 2 unmet, 2 rounds | no | stalled, escalate |
| Limit case | 1 unmet after round 3, each fix exposing a new gap | Round 4 ends with 1 unmet | 1 unmet | yes | limit reached, report |

**Check:** `loop-check` reports a cycle, an exit, a limit on every route, and stall and escalation paths; no warnings kept.
````

The note on why it passes the quality checks: the done test is checked by a second person, the limit decision sits on every continuing route, each stop has its own terminal, and the only side effect (posting) is outside the loop.
