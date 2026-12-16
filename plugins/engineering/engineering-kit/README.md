# engineering-kit

Makes coding agents follow GRASP, OOAD layering and component structure without reminders: a design contract, an architecture checker with a baseline, Claude Code hooks, and component design.

| Skill | What it does |
|-------|--------------|
| `component-design` | Breaks a screen or feature into reusable components with clear props, state ownership and loading, empty and error states, before and while building UI in React Native, Expo, Flutter, Compose or SwiftUI. Use when UI files grow large, repeat markup or mix logic with layout. |
| `design-guard` | Makes every coding agent follow GRASP, OOAD layering, component structure and platform rules without being reminded - installs a design contract, an architecture checker with a baseline, and hooks into a repository. Use when agents produce tangled code or you keep repeating design rules. |

## Why you no longer have to remind the agent

| Layer | Works in | What happens |
|-------|----------|--------------|
| Session hook | Claude Code | The design contract is added at the start of every session in a code project |
| Edit hook | Claude Code | Each edited source file is checked and new violations go back to the agent. It never blocks |
| Contract in `AGENTS.md` | Every host that reads it | Installed by `design-guard` |
| `.design-kit/design-check.mjs` | Any terminal, hook or CI | Fails on new violations; existing ones are in the baseline |

Turn the hooks off for one repository with `{ "enabled": false }` in `.design-kit/config.json`.

The checker reads file names, imports and simple patterns. It finds misplaced I/O, wrong dependency directions, oversized units and platform mistakes; it cannot judge whether a responsibility has the right owner.

In Claude Code, installing this plugin also installs: `grasp-kit`, `ooad-kit`. Other hosts have no plugin dependencies: install those too.

Quick install in Claude Code:

```shellscript
/plugin install engineering-kit --marketplace ofcskn/plugins
```

Installation for every host is in the [repository README](../../../README.md#install). MIT licensed.
