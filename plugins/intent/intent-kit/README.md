# intent-kit

Intent engineering skills. Each skill takes the goal behind a request (what must be true afterwards, why, for whom and how success is judged) and turns it into the artefact the work needs, instead of working from the literal wording of the request.

Start with `intent-to-brief`. It writes the intent brief that every other skill reads.

| Skill | Output |
|-------|--------|
| `intent-to-brief` | Intent brief: outcome, why, audience, definition of done, constraints, ranked priorities, non-goals, open questions |
| `intent-to-evidence` | Evidence requirements and an evidence ledger with provenance, gaps and refusals |
| `intent-to-report` | An answer-first report for a named reader and decision |
| `intent-to-prompt` | A prompt or system prompt built from the goal, not from steps |
| `intent-to-plan` | A backwards-planned plan with verifiable milestones and stop conditions |
| `intent-to-eval` | Gates, a weighted rubric, test cases and pass thresholds |
| `intent-to-guardrails` | Allowed, gated and forbidden actions, budgets, escalation triggers |
| `intent-to-routing` | An intent taxonomy and routing table, or one classification |
| `intent-to-handoff` | A self-contained delegation brief |
| `intent-to-decision` | A decision record with criteria fixed before options |
| `intent-to-metrics` | A primary metric, leading indicators and guardrail metrics |
| `intent-to-spec` | A traced, testable product or technical specification |
| `intent-to-review` | A review against the intent, with a verdict and fixes |
| `intent-to-content` | Content built around reader, job, channel and proof |

A typical chain: `intent-to-brief` → `intent-to-evidence` → `intent-to-report` → `intent-to-review`.

Quick install in Claude Code:

```shellscript
/plugin install intent-kit --marketplace ofcskn/plugins
```

Installation for Claude Code, Codex, Antigravity and Chainabit is in the [repository README](../../../README.md#install). MIT licensed.
