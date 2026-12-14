---
name: intent-to-handoff
description: Package an intent into a self-contained handoff for another agent, sub-agent, contractor or teammate, covering the goal, why it matters, what is already known or ruled out, scope boundaries, authority, deliverable format and how the work will be checked, so the receiver can succeed without the original conversation. Use when delegating, spawning a sub-agent, writing an issue or ticket, briefing a colleague or passing work between sessions.
license: MIT
metadata:
  author: ofcskn
  group: intent
  version: "1.0.0"
---

# Intent to handoff

> **Intent principle.** Intent prompting (often called intent engineering) means telling an AI not just what to produce, but why you want it and what decision, action, or outcome it needs to support. A prompt is only a projection of your goal: stating the real objective up front stops the model from guessing or giving generic filler.

The receiver of a handoff knows only what the handoff says. Every unstated assumption becomes either a question or a mistake. This skill writes a handoff that carries the intent, not just the task.

## Start from the intent

If no intent brief exists, write one first (see `intent-to-brief`). A handoff is a brief plus everything the receiver cannot see: what has been tried, where to look and what they are allowed to do.

## Procedure

1. **State the goal and the reason in two sentences.** A receiver who knows why can make the right call in situations nobody anticipated.
2. **Give the definition of done** as checks the receiver can run themselves.
3. **Transfer the knowledge.** List what is already established, what has been ruled out (and why), and where the relevant material lives (files, links, people, prior decisions). Point to sources instead of pasting them.
4. **Draw the scope boundaries.** Say what is in scope, what is explicitly out of scope, and what must not be touched.
5. **Grant authority explicitly.** List what the receiver may decide alone, what needs approval and what is forbidden. If they have no authority for irreversible or external actions, say so.
6. **Specify the deliverable.** Give its format, its location and its level of detail. Ask for raw evidence alongside conclusions, and for uncertainty to be marked.
7. **Say how the work will be checked**, so the receiver can check it first.
8. **Avoid anchoring the receiver.** If you want an independent judgement, do not include your own conclusion. If you include a hypothesis, label it as one and ask for it to be tested, not confirmed.
9. **Give a stop rule and a return channel.** Say when to stop and report instead of continuing, and how to report blockers.

## Output

```markdown
## Handoff: <short title>

**Goal:** <outcome> because <why>.
**Done when:**
1. <check>
2. <check>

**Already known:** <facts, with sources>
**Ruled out:** <approach, and why>
**Where to look:** <paths, links, people>

**In scope:** ... · **Out of scope:** ... · **Do not touch:** ...
**You may:** ... · **Ask before:** ... · **Never:** ...

**Deliverable:** <format, location, detail; mark uncertainty; include evidence>
**Stop and report if:** <conditions>
```

## Quality checks

- Could the receiver do the work if the original conversation were deleted?
- Is every reference resolvable (a path, a link, a name) rather than "the file we discussed"?
- Is the receiver's authority stated, not implied?
- Is a hypothesis presented as a question to test rather than as a conclusion to confirm?

## Anti-patterns

- "Fix the bug we talked about."
- Handing over a conclusion and asking for confirmation, which produces confirmation.
- Pasting large dumps instead of pointing to sources.
- Leaving out what was already tried, so the receiver repeats it.
