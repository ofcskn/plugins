# Loop patterns

Six loop patterns, each as a ready Mermaid flowchart. Generate any of them with `node scripts/loop-skeleton.mjs --pattern <id> --intent "<text>" --max <n> --patience <n>`, then edit the labels so they name your done test, your progress measure and your limits.

Every pattern has the same skeleton:

- a start node that states the intent,
- one step node that changes one thing,
- a **done test** decision with a success terminal,
- a **progress** decision with a stall terminal that escalates,
- one **limit** decision that every continuing route passes through, with a limit terminal,
- a back edge from the limit decision to the step.

`scripts/loop-check.mjs` verifies that skeleton. Choose the pattern by the kind of check the intent needs, not by habit.

| Pattern | Use when the check is | Stalls when |
|---------|-----------------------|-------------|
| `refine` | a rubric or criteria list | the score does not improve for N rounds |
| `build-test-fix` | automated tests or checks | the same failure repeats N rounds |
| `research` | coverage of a question by evidence | a round adds no new evidence |
| `experiment` | a measured target | nothing new is learned for N rounds |
| `monitor` | a reading against a range | the source cannot be read N runs in a row |
| `agent` | the evidence that the goal is met | the agent is no closer for N steps |

## Refine loop (`refine`)

Use when the output is a document, prompt, design or message and quality is judged against criteria. Done test: a rubric or checklist where every criterion is met. Progress: the rubric score or the number of unmet criteria falls each round. Change one thing per round so you can tell what helped.

```mermaid
%% intent-loop
flowchart TD
  accTitle: Refine loop
  accDescr: Draft or revise, check against the done criteria, and stop on success, stall, limit or escalation.
  start(["Intent: State the intent here"]) --> step["Draft or revise: change one thing"]
  step --> count["Round plus one"]
  count --> check{"Every done criterion met?"}
  check -->|"yes"| done(["Stop: done, deliver the result"])
  check -->|"no"| better{"Better than last round?"}
  better -->|"no, 2 rounds in a row"| stalled(["Stop: stalled, escalate to the owner"])
  better -->|"yes"| limit{"Round 5 reached or budget spent?"}
  limit -->|"yes"| out(["Stop: limit reached, report the best result"])
  limit -->|"no"| step
  %% budget: set a time or cost budget and name who authorised it
```

## Build, test and fix loop (`build-test-fix`)

Use when code, configuration or data must pass automated checks. Done test: the checks pass **and** a review that they encode the intent. Progress: a different, smaller failure each round; the same failure repeated is a stall. Both outcomes of the second decision rejoin the single limit check.

```mermaid
%% intent-loop
flowchart TD
  accTitle: Build, test and fix loop
  accDescr: Make the smallest change, run the checks, and stop on success, repeated failure, limit or escalation.
  start(["Intent: State the intent here"]) --> change["Make the smallest change toward the goal"]
  change --> run["Run the checks"]
  run --> pass{"All checks pass?"}
  pass -->|"yes"| meets{"Meets the intent, not only the checks?"}
  meets -->|"yes"| done(["Stop: done, deliver the change"])
  meets -->|"no"| limit
  pass -->|"no"| same{"Same failure as last round?"}
  same -->|"yes, 2 rounds in a row"| stalled(["Stop: stalled, escalate with the failure log"])
  same -->|"no"| limit{"Round 5 reached or budget spent?"}
  limit -->|"yes"| out(["Stop: limit reached, report what passes and what fails"])
  limit -->|"no"| change
  %% budget: set a time or cost budget and name who authorised it
```

## Research loop (`research`)

Use when a question must be answered from sources. Done test: every part of the question has evidence that was judged by its own source (see `intent-to-evidence`). Progress: new evidence per round; a round that adds nothing counts toward the stall. Report gaps, never fill them with guesses.

```mermaid
%% intent-loop
flowchart TD
  accTitle: Research loop
  accDescr: Gather evidence, check coverage against the question, and stop on coverage, no new evidence, limit or escalation.
  start(["Intent: State the intent here"]) --> gather["Gather evidence for the biggest open gap"]
  gather --> judge["Judge each item by its own source"]
  judge --> covered{"Question answered with enough evidence?"}
  covered -->|"yes"| done(["Stop: answered, write up with sources and limits"])
  covered -->|"no"| newinfo{"Did this round add new evidence?"}
  newinfo -->|"no, 2 rounds in a row"| stalled(["Stop: no new evidence, escalate the open gaps"])
  newinfo -->|"yes"| limit{"Round 5 reached or budget spent?"}
  limit -->|"yes"| out(["Stop: limit reached, report findings and gaps"])
  limit -->|"no"| gather
  %% budget: set a time or cost budget and name who authorised it
```

## Experiment loop (`experiment`)

Use when a hypothesis is tested by running something and measuring it. Done test: the target metric is met with its window and unit stated. Guardrails come first, before each run. Anything that spends money or changes an external system is gated by the owner, not run inside the loop.

```mermaid
%% intent-loop
flowchart TD
  accTitle: Experiment loop
  accDescr: State a hypothesis, run it, measure, and stop on the target, a stall, the limit or an unsafe result.
  start(["Intent: State the intent here"]) --> hypo["State one hypothesis and its success metric"]
  hypo --> guard{"Safe to run within the guardrails?"}
  guard -->|"no"| unsafe(["Stop: guardrail tripped, escalate to the owner"])
  guard -->|"yes"| run["Run the experiment and measure"]
  run --> target{"Target met with the stated window and unit?"}
  target -->|"yes"| done(["Stop: target met, report the evidence"])
  target -->|"no"| learn{"Did we learn something new?"}
  learn -->|"no, 2 rounds in a row"| stalled(["Stop: stalled, escalate the results"])
  learn -->|"yes"| limit{"Experiment 5 reached or budget spent?"}
  limit -->|"yes"| out(["Stop: limit reached, report what was learned"])
  limit -->|"no"| hypo
  %% budget: set a time or cost budget and name who authorised it
```

## Monitoring loop (`monitor`)

Use when something is watched on a schedule and a human is alerted on drift. The loop observes and reports; it does not fix. Its natural exits are drift (alert), retirement and an unreadable source. The schedule itself belongs to the host; running it unattended needs the owner's explicit authorization.

```mermaid
%% intent-loop
flowchart TD
  accTitle: Monitoring loop
  accDescr: Observe on a schedule, compare with the target, alert a human on drift, and stop at the run limit or on retirement.
  start(["Intent: State the intent here"]) --> observe["Observe: read the metric for the stated window"]
  observe --> compare{"Within the target range?"}
  compare -->|"yes"| quiet["Record the reading, no action"]
  compare -->|"no"| alert(["Stop: drift, alert the owner with the reading"])
  quiet --> limit{"Run 5 reached or loop retired?"}
  limit -->|"yes"| out(["Stop: retired, report the readings"])
  limit -->|"no"| wait["Wait for the next scheduled run"]
  wait --> observe
  observe -.->|"error 2 runs in a row"| broken(["Stop: source unreadable, escalate to the owner"])
  %% budget: set a time or cost budget and name who authorised it
```

## Agent loop (`agent`)

Use when an agent works toward a goal in steps. The gate before any external or irreversible action sends the decision to a human instead of acting. Done test: the evidence shows the intent met, not that the agent believes it is. Pair with `intent-to-guardrails` for the allowed and forbidden actions.

```mermaid
%% intent-loop
flowchart TD
  accTitle: Agent loop
  accDescr: Plan one step, act inside the guardrails, observe, and stop on success, stall, limit or a human decision.
  start(["Intent: State the intent here"]) --> plan["Plan the next step toward the goal"]
  plan --> gate{"Needs an external or irreversible action?"}
  gate -->|"yes"| ask(["Stop: ask the owner to authorise this action"])
  gate -->|"no"| act["Act inside the guardrails"]
  act --> observe["Observe the result"]
  observe --> goal{"Intent met by the evidence?"}
  goal -->|"yes"| done(["Stop: done, report the evidence"])
  goal -->|"no"| moved{"Closer to the goal than last step?"}
  moved -->|"no, 2 steps in a row"| stalled(["Stop: stalled, escalate with what was tried"])
  moved -->|"yes"| limit{"Step 5 reached or budget spent?"}
  limit -->|"yes"| out(["Stop: limit reached, report progress"])
  limit -->|"no"| plan
  %% budget: set a time or cost budget and name who authorised it
```

## Dry-run table

Fill this in with the real intent before trusting a loop. Include one run that succeeds, one that stalls and one that hits the limit.

```markdown
| Iteration | State in | Action | Check result | Progress? | Decision |
|-----------|----------|--------|--------------|-----------|----------|
| 1 | Draft v0, 4 criteria unmet | Rewrote the opening | 3 unmet | yes | continue |
| 2 | Draft v1, 3 unmet | Added the missing evidence | 0 unmet | yes | stop: done |
```

## Adapting a pattern

- Replace the generic labels with your done test, for example "All 12 acceptance tests pass?".
- Keep one limit decision. If you add a second continue route, point it at the same limit decision.
- Add a gate before any step that publishes, spends, deletes or contacts people, and end it in a terminal that asks the owner. Do not run those steps inside the loop.
- Keep the `%% intent-loop` line so tools know to check the diagram as a loop.
