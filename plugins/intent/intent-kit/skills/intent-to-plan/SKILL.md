---
name: intent-to-plan
description: Turn an intent into an execution plan that works backwards from the definition of done, with milestones that each prove progress, dependencies, owners, checkpoints, risks and explicit stop conditions. Use when a goal needs several steps, people, agents or sessions, when planning a project, migration, launch or investigation, or before starting long-running autonomous work.
license: MIT
metadata:
  author: ofcskn
  group: intent
  version: "1.0.0"
---

# Intent to plan

> **Intent principle.** Intent prompting (often called intent engineering) means telling an AI not just what to produce, but why you want it and what decision, action, or outcome it needs to support. A prompt is only a projection of your goal: stating the real objective up front stops the model from guessing or giving generic filler.

A plan is a path from the current state to the outcome in the intent. This skill works backwards from the definition of done. Every step in the resulting plan exists because a success criterion needs it, and every milestone can be verified.

## Start from the intent

If no intent brief exists, write one first (see `intent-to-brief`). The plan needs the outcome, the definition of done, the constraints (time, budget, people, tools) and the ranked priorities. Without them, a plan optimises for the wrong thing.

## Procedure

1. **Describe the current state.** List what exists, what is known and what is blocked. Verify these facts; do not assume them.
2. **Work backwards from each success criterion.** For each criterion, ask what must be true just before it is met, and repeat until you reach the current state.
3. **Group the work into milestones.** A milestone is a verifiable state ("the staging deploy passes the smoke test"), not an activity ("work on the deploy"). Each milestone states how it is verified.
4. **Order the work by dependency and risk.** Do the riskiest or least certain step early, while changing course is still cheap. Mark the steps that can run in parallel.
5. **Assign an owner and the inputs each step needs.** The owner may be a person, an agent or a tool. A step whose owner lacks the access or authority it requires is a blocker.
6. **Add checkpoints.** At each checkpoint, check the result against the intent and decide whether to continue, adjust or stop. Place a checkpoint before every irreversible or external action (publishing, spending, deleting, contacting people).
7. **Write the stop conditions.** State when to halt and escalate instead of improvising: a budget exceeded, an unexpected external state, a material ambiguity, a failed verification.
8. **List the risks with their responses.** For each risk give its likelihood, its impact and the planned response (avoid, reduce, accept or detect early).
9. **Cut what does not serve a criterion.** Work that maps to no success criterion is scope creep. Remove it or turn it into a non-goal.

## Output

```markdown
## Plan: <outcome>

**Definition of done:** <criteria, numbered>
**Constraints:** <time, budget, access, policy>
**Current state:** <verified facts>

| # | Milestone (verifiable state) | Serves | Steps | Owner | Depends on | Verified by |
|---|------------------------------|--------|-------|-------|------------|-------------|
| M1 | ... | DoD 1 | ... | ... | - | ... |

### Checkpoints
- After M1: <what to check against the intent; continue / adjust / stop>

### Stop and escalate if
- <condition> → <who to ask, with what information>

### Risks
| Risk | Likelihood | Impact | Response |

### Not in this plan (non-goals)
- ...
```

## Quality checks

- Does every milestone trace back to a success criterion?
- Can every milestone be verified by someone other than its owner?
- Is there a checkpoint before every irreversible or external action?
- Are the stop conditions specific enough for an autonomous agent to apply?
- Is the riskiest unknown resolved early in the plan?

## Anti-patterns

- Milestones that are activities ("research", "build") rather than states.
- A plan with no stop conditions, which invites improvisation.
- Detailed steps for distant phases that will change anyway. Keep later phases coarse.
- Assuming that access, credentials or approvals exist without checking.
