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
| `intent-to-mermaid` | Mermaid diagrams of an idea in the type that fits the question, walked through with a happy, failure and edge path |
| `intent-to-loop` | A loop contract drawn as a Mermaid flowchart with a done test, limits and exits, dry-run and checked |

A typical chain: `intent-to-brief` → `intent-to-evidence` → `intent-to-report` → `intent-to-review`. To test an idea before building it: `intent-to-brief` → `intent-to-mermaid` → `intent-to-loop`.

## Scripts and hook

The two diagram skills ship offline helper scripts inside their own folders. They need Node.js 18 or later, read only the file you name, write nothing and make no network call.

| Script | Use |
|--------|-----|
| `skills/intent-to-mermaid/scripts/mermaid-lint.mjs <file>` | Lints a diagram or the Mermaid fences of a Markdown file |
| `skills/intent-to-loop/scripts/loop-skeleton.mjs --pattern <id> --intent "<text>"` | Prints a loop for one of six patterns |
| `skills/intent-to-loop/scripts/loop-check.mjs <file>` | Checks that a loop has a cycle, an exit and a limit on every route |

On Claude Code the plugin also registers a `PostToolUse` hook (`hooks/hooks.json`). After Write, Edit or MultiEdit it lints Mermaid in the written `.mmd`, `.mermaid` or Markdown file, and checks diagrams marked `%% intent-loop` as loops. It is read-only, never blocks a tool call and prints nothing when there is nothing to report. Other hosts do not run it (`agy plugin validate` lists `hooks/hooks.json` as not loaded; that is expected). Run the scripts by hand there. Chainabit grants a plugin no shell authority, so the scripts run only when your local tool policy allows the command.

Quick install in Claude Code:

```shellscript
/plugin install intent-kit --marketplace ofcskn/plugins
```

Installation for Claude Code, Codex, Antigravity and Chainabit is in the [repository README](../../../README.md#install). MIT licensed.
