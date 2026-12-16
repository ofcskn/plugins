# grasp-kit

GRASP design and review: assign every responsibility with the nine patterns before coding, and audit existing code for misplaced logic, coupling and cohesion faults.

| Skill | What it does |
|-------|--------------|
| `grasp-design` | Assigns every responsibility in a feature to the right class, hook or module with the nine GRASP patterns before any code is written. Use when designing a feature, deciding where logic belongs, or when an agent is about to add code to whatever file is open. |
| `grasp-review` | Audits existing code or a diff for GRASP violations - misplaced logic, high coupling, low cohesion, type switches, god classes - and returns prioritised refactorings with file and line. Use for code review, for cleaning up agent-written code, or before building on a messy module. |

Quick install in Claude Code:

```shellscript
/plugin install grasp-kit --marketplace ofcskn/plugins
```

Installation for every host is in the [repository README](../../../README.md#install). MIT licensed.
