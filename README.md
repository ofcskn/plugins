# ofcskn plugins

[Türkçe](README.tr.md)

An open hub of portable [Agent Skills](https://agentskills.io) for **Chainabit**, **Claude Code**, **Codex** and **Antigravity (`agy`)**. Every skill starts from the goal behind a request, not from its wording.

<p align="center">
  <img src="assets/banner.svg" alt="Terminal-style banner reading PLUGINS: prompts are projections, intent is the source" width="100%">
</p>

<p align="center"><a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-0f6b2a?style=for-the-badge&labelColor=070907"></a> <a href="https://github.com/ofcskn/plugins/actions/workflows/validate.yml"><img alt="Validate workflow status" src="https://img.shields.io/github/actions/workflow/status/ofcskn/plugins/validate.yml?branch=main&label=validate&style=for-the-badge&labelColor=070907&color=0b5cad"></a> <a href="https://agentskills.io/specification"><img alt="Built on the Agent Skills specification" src="https://img.shields.io/badge/agent%20skills-spec-b3122d?style=for-the-badge&labelColor=070907"></a> <a href="CONTRIBUTING.md"><img alt="Pull requests welcome" src="https://img.shields.io/badge/PRs-welcome-006064?style=for-the-badge&labelColor=070907"></a> <a href="https://github.com/ofcskn/plugins/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/ofcskn/plugins?style=for-the-badge&labelColor=070907&color=f2f2f2"></a></p>

<h3 align="center">Stop prompting the surface. Ship the intent.</h3>

```text
$ intent --why --who --done
[ ok ] why    which decision, action or outcome must this support?
[ ok ] who    who reads it, uses it, acts on it?
[ ok ] done   how will we know it worked?
> skills loaded. guessing disabled.
```

## Quick start (30 seconds)

Pick your host. Each block installs `intent-kit`; see the [catalogue](#catalogue) for the other plugins.

**Chainabit**

```shellscript
git clone https://github.com/ofcskn/plugins.git && cd plugins
chainabit plugins add ./plugins/intent/intent-kit --to local --confirm-install
chainabit plugins activate plugin-intent-kit --confirm-activate
```

**Claude Code**

```shellscript
claude plugin marketplace add ofcskn/plugins
claude plugin install intent-kit@ofcskn-plugins
```

**Codex**

```shellscript
codex plugin marketplace add ofcskn/plugins
codex plugin add intent-kit@ofcskn-plugins
```

**Antigravity (`agy`)**

```shellscript
git clone https://github.com/ofcskn/plugins.git && cd plugins
agy plugin install ./plugins/intent/intent-kit
```

Then tell your agent what you are really after:

> "Write the report for the board, and first work out what decision it has to support."

Details, updates and other install paths are under [Install](#install).

## About

A small, open plugin hub. Plugins are plain Markdown and JSON, with optional Node.js helper scripts whose network use each plugin README states, and each one is checked against the Agent Skills specification. Anyone can propose a skill through an issue; a maintainer reviews and merges every change. No runtime, no lock-in: skills you can read in a minute.

| Host | How it loads the plugin |
|------|-------------------------|
| **Chainabit** | Plugin package (`chainabit-plugin.json`) or `.chainabit/skills` folders |
| **Claude Code** | Plugin marketplace (`.claude-plugin/`) |
| **Codex** | Plugin marketplace (`.agents/plugins/marketplace.json`, `.codex-plugin/`) |
| **Antigravity (`agy`)** | Plugin folder (`.antigravity-plugin/`) or Agent Skills folders |

## Who it is for

- **Developers and teams using coding agents** who are tired of generic answers to vague prompts.
- **Prompt, agent and eval engineers** who want briefs, rubrics, guardrails and handoffs as reusable skills.
- **Plugin authors** who want one repository layout that loads in four hosts.
- **Contributors**: the issues labelled [good first issue](https://github.com/ofcskn/plugins/labels/good%20first%20issue) are small and well scoped.

## Requirements

- One of: Claude Code, Codex, Antigravity (`agy`) or the Chainabit CLI.
- `git`, to clone or to let your host fetch the marketplace.
- Node.js 18 or later, only for the helper scripts in `scripts/` (`validate.mjs`, `install-skills.mjs`). The skills themselves need nothing.

## Catalogue

### Intent

These plugins start from intent: the goal behind a request (what must be true afterwards, why, for whom and how success is judged) rather than from its literal wording.

| Plugin | Skills | What it does |
|--------|--------|--------------|
| [`intent-kit`](plugins/intent/intent-kit/README.md) | 17 | Turns an intent into the work itself, with every risky step gated behind your approval. |

**`intent-kit` skills.** Start with `intent-to-brief`; every other skill reads the brief it produces. The skills act: each one carries out its procedure with the agent's tools and reports what is done, what needs your approval and what is blocked. Reading, testing and writing files in the working directory happen without asking; publishing, sending, spending, deleting and anything that uses credentials wait for you. The skills also call each other, so that one skill does the work and another checks it.

| Skill | Turns an intent into… | Use when |
|-------|----------------------|----------|
| `intent-to-brief` | an intent brief: outcome, why, audience, definition of done, constraints, ranked priorities, non-goals, open questions | a request is vague, or before any other intent skill |
| `intent-to-evidence` | evidence requirements and an evidence ledger with provenance, coverage gaps and refusals | a question must be answered from data, not opinion |
| `intent-to-report` | an answer-first report for a named reader and decision, with every claim tied to evidence | a report, analysis, audit or status update is needed |
| `intent-to-prompt` | a prompt or system prompt stating goal, audience, success criteria, priorities and output contract | writing or fixing a prompt or agent instruction |
| `intent-to-plan` | a backwards-planned execution plan with verifiable milestones, checkpoints and stop conditions | multi-step, multi-person or long-running work |
| `intent-to-eval` | gates, a weighted rubric, typical, edge, adversarial and out-of-scope test cases, and thresholds | defining "done", building evals, comparing versions |
| `intent-to-guardrails` | allowed, gated and forbidden actions, budgets, escalation triggers and a safe failure mode | before giving an agent autonomy, tools or money |
| `intent-to-routing` | an intent taxonomy and routing table, or the classification of one request | chatbots, triage, dispatchers, tool selection |
| `intent-to-handoff` | a self-contained delegation brief for an agent or a person | delegating, spawning sub-agents, writing tickets |
| `intent-to-decision` | a decision record: criteria fixed first, real options, evidence, recommendation, cruxes | choosing between options; ADRs |
| `intent-to-metrics` | one primary metric, leading indicators, guardrail metrics, baselines and a decision rule | KPIs, OKRs, experiment metrics |
| `intent-to-spec` | a traced, testable product or technical specification | feature specs, PRDs, RFCs, implementation issues |
| `intent-to-review` | a review of an output against its intent, with a verdict and prioritised fixes | QA, code review, "did this solve the problem?" |
| `intent-to-content` | content built around reader, job, channel and proof, in testable variants | posts, emails, landing copy, ads |
| `intent-to-council` | a hard question put to a council of your own installed agents (Codex, Claude Code, Chainabit, Antigravity, Cursor), read-only, default model, medium effort; weighed, then acted on | high-stakes decisions, design reviews, second opinions |
| `intent-to-mermaid` | Mermaid diagrams of an idea in the type that fits the question (flowchart, sequence, class, state, ER, journey, Gantt, mind map and more), walked through on a happy, a failure and an edge path | design reviews, process maps, data models, plans |
| `intent-to-loop` | a loop contract (done test, progress measure, limits, stop conditions, escalation) drawn as a Mermaid flowchart with an exit for every cycle, dry-run and checked | refine, build-test-fix, research, experiment, monitoring and agent loops |

### Git

| Plugin | Skills | What it does |
|--------|--------|--------------|
| [`git-kit`](plugins/git/git-kit/README.md) | 2 | Brings a repository's git operations to standard and runs the issue, branch and pull request flow. |

| Skill | Turns an intent into… | Use when |
|-------|----------------------|----------|
| `git-standardize` | an audited and repaired repository: branching model, community files, checks, hooks, and GitHub settings behind approval | setting up, cleaning up or publishing a repository |
| `git-flow` | one merged change on an `<app>/<app>-<issue>-<description>` branch | starting work, opening or merging a pull request, tidying branches |

Install it like `intent-kit` below, with `git-kit` in its place (`plugins/git/git-kit`).

### Engineering

Design rules that apply by themselves. Start with `engineering-kit` and run `design-guard` once per repository.

| Plugin | Skills | What it does |
|--------|--------|--------------|
| [`engineering-kit`](plugins/engineering/engineering-kit/README.md) | 2 | Makes coding agents follow GRASP, OOAD layering and component structure without reminders: a design contract, an architecture checker with a baseline, Claude Code hooks, and component design. |
| [`grasp-kit`](plugins/engineering/grasp-kit/README.md) | 2 | GRASP design and review: assign every responsibility with the nine patterns before coding, and audit existing code for misplaced logic, coupling and cohesion faults. |
| [`ooad-kit`](plugins/engineering/ooad-kit/README.md) | 2 | Object-oriented analysis and design: use cases, domain model and UML diagrams before code, then interaction and class design with tests traced to use cases. |

### Mobile

Each technology has a setup skill and a feature skill. In Claude Code a technology kit brings the design and platform kits with it.

| Plugin | Skills | What it does |
|--------|--------|--------------|
| [`platform-kit`](plugins/mobile/platform-kit/README.md) | 2 | Mobile platform rules: build and review iOS screens against Apple Human Interface Guidelines, and verify Android screens on a device, including touch targets and labels measured with adb. |
| [`expo-kit`](plugins/mobile/expo-kit/README.md) | 2 | Expo and Expo Go apps the structured way: set up from nothing and build features with components, hooks, repositories and native iOS and Android behaviour. |
| [`react-native-kit`](plugins/mobile/react-native-kit/README.md) | 2 | React Native apps the structured way: choose Expo or bare, set up layers and native navigation, and build features with components, hooks and repositories. |
| [`flutter-kit`](plugins/mobile/flutter-kit/README.md) | 2 | Flutter apps the structured way: the official view, view model and repository architecture, adaptive Material and Cupertino UI, for setup and features. |
| [`kotlin-kit`](plugins/mobile/kotlin-kit/README.md) | 2 | Native Android apps the structured way: Kotlin, Jetpack Compose, Material 3 and the official layered architecture, for setup and features. |
| [`swift-kit`](plugins/mobile/swift-kit/README.md) | 2 | Native iOS apps the structured way: SwiftUI, observable models and layers enforced by Swift packages, for setup and features. |
| [`port-kit`](plugins/mobile/port-kit/README.md) | 2 | Port a mobile app to another technology: reverse engineer it into a neutral specification, then rebuild it with data continuity and a parity check. |

## The intent principle

Every skill in this repository starts from intent, and `scripts/validate.mjs` refuses a skill that omits this sentence:

> Intent prompting (often called intent engineering) means telling an AI not just what to produce, but why you want it and what decision, action, or outcome it needs to support. A prompt is only a projection of your goal: stating the real objective up front stops the model from guessing or giving generic filler.

A skill therefore asks for the goal, the audience and the definition of done before it produces anything, and it names what the result must support.

### References

Primary sources only: specifications, official documentation, and papers (most are arXiv preprints and are marked as such). Nothing is copied from them; follow the links. Blog posts and vendor marketing are deliberately not cited.

| Topic | Source | Type |
|-------|--------|------|
| Skill format and progressive disclosure | [Agent Skills specification](https://agentskills.io/specification) | Specification |
| Prompting techniques, surveyed | Schulhoff et al., [The Prompt Report: A Systematic Survey of Prompt Engineering Techniques](https://arxiv.org/abs/2406.06608), 2024 | arXiv preprint |
| What goes into a model's context | Mei et al., [A Survey of Context Engineering for Large Language Models](https://arxiv.org/abs/2507.13334), 2025 | arXiv preprint |
| Curating context for agents | Anthropic, [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) | Official engineering article |
| Prompting guidance | [Claude prompt engineering overview](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview) and [OpenAI prompt engineering guide](https://developers.openai.com/api/docs/guides/prompt-engineering) | Official documentation |
| Goals that are stated badly get gamed (`intent-to-guardrails`, `intent-to-metrics`) | Amodei et al., [Concrete Problems in AI Safety](https://arxiv.org/abs/1606.06565), 2016; Manheim and Garrabrant, [Categorizing Variants of Goodhart's Law](https://arxiv.org/abs/1803.04585), 2018; DeepMind, [Specification gaming: the flip side of AI ingenuity](https://deepmind.google/blog/specification-gaming-the-flip-side-of-ai-ingenuity/) | arXiv preprints; official article |
| Intent classification and out-of-scope requests (`intent-to-routing`) | Larson et al., [An Evaluation Dataset for Intent Classification and Out-of-Scope Prediction](https://arxiv.org/abs/1909.02027), EMNLP-IJCNLP 2019 | Peer-reviewed paper |

References are verified when they are added. Propose another through an issue, with the link and what it supports.

## Install

Each host below installs the whole plugin. To install only some skills, see [Any other Agent Skills host](#any-other-agent-skills-host).

### Chainabit

Chainabit installs the plugin package (`chainabit-plugin.json`) from this repository, pinned to a commit. The package stays inactive until you activate it, and activation grants no file, shell, network or account authority. The plugin requests none.

```shellscript
chainabit plugins add https://github.com/ofcskn/plugins.git --to local \
  --revision <40-character-commit-sha> --path plugins/intent/intent-kit
# review the package, digest and requests it shows, then:
chainabit plugins add https://github.com/ofcskn/plugins.git --to local \
  --revision <40-character-commit-sha> --path plugins/intent/intent-kit --confirm-install
chainabit plugins activate plugin-intent-kit --confirm-activate
chainabit plugins status --local
```

Other ways to install:

- **One skill to the cloud workspace,** so that cloud agents can use it: `chainabit skills add plugins/intent/intent-kit/skills/intent-to-report --to cloud`. The command shows the files, then asks for `--confirm`.
- **Plain skill folders:** copy skills to `~/.chainabit/skills` (user) or `<repo>/.chainabit/skills` (project, trusted folders only). No import is needed:

  ```shellscript
  node scripts/install-skills.mjs --plugin intent/intent-kit --target chainabit
  ```

Chao loads a skill by name when a task needs it. It sees each skill's name and the first 300 characters of its description.

### Claude Code

```shellscript
claude plugin marketplace add ofcskn/plugins
claude plugin install intent-kit@ofcskn-plugins
```

On Claude Code 2.1.275 or later, one step also works: `/plugin install intent-kit --marketplace ofcskn/plugins`. Inside a session, the two steps are `/plugin marketplace add ofcskn/plugins` and `/plugin install intent-kit@ofcskn-plugins`. Claude invokes the skills on its own when a request matches their description. You can also call one directly: `/intent-kit:intent-to-report`. Update with `claude plugin marketplace update ofcskn-plugins`.

To share the plugin with a team, add it to the project's `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "ofcskn-plugins": { "source": { "source": "github", "repo": "ofcskn/plugins" } }
  },
  "enabledPlugins": { "intent-kit@ofcskn-plugins": true }
}
```

**Claude apps and the API:** zip one skill folder (for example `plugins/intent/intent-kit/skills/intent-to-report`) and upload it under *Settings → Capabilities → Skills*, or through the Skills API.

### Codex

```shellscript
codex plugin marketplace add ofcskn/plugins
codex plugin add intent-kit@ofcskn-plugins
```

Codex reads the marketplace from `.agents/plugins/marketplace.json` and the plugin from `.codex-plugin/plugin.json`. Mention a skill by name (`$intent-to-report`) or let Codex choose it from the description. Update with `codex plugin marketplace upgrade`.

Without the plugin system, copy the skills to a folder Codex reads: `~/.agents/skills` for the user, or `.agents/skills` in a repository.

```shellscript
node scripts/install-skills.mjs --plugin intent/intent-kit --target agents
```

### Antigravity (`agy`)

Antigravity loads a plugin from a folder that holds `.antigravity-plugin/plugin.json`:

```shellscript
git clone https://github.com/ofcskn/plugins.git
agy plugin validate plugins/plugins/intent/intent-kit
agy plugin install plugins/plugins/intent/intent-kit
```

Alternatively, install the skills as plain Agent Skills, which `agy` reads from `~/.agents/skills` (all workspaces), `~/.gemini/skills` or `.agents/skills` in a workspace:

```shellscript
node scripts/install-skills.mjs --plugin intent/intent-kit --target agents
```

The skills then appear in `/skills` and in `/` autocomplete.

### Any other Agent Skills host

Copy the skill folders you want into the host's skills directory. `scripts/install-skills.mjs` does this; it needs Node 18 or later and no dependencies.

```shellscript
node scripts/install-skills.mjs --plugin intent/intent-kit --target <agents|claude|chainabit|gemini|path> \
  [--only intent-to-brief,intent-to-report] [--force] [--dry-run]
```

## Example

Ask: *"Write a social post about sustainable fitness habits."* With `intent-to-brief` loaded, the agent first answers the intent, then writes:

```text
Outcome        readers click through to the new article
Why            drive traffic to the blog
Audience       busy adults who tried and dropped workout plans
Done when      one post under 280 characters, one habit, one link, no medical claims
Priorities     1. accuracy  2. click-through  3. brevity
Non-goals      a thread, hashtag stuffing, product promotion
Open question  which platform? default: LinkedIn
```

The brief then feeds `intent-to-content`, `intent-to-report`, `intent-to-eval` and the other skills.

## Help

Questions and ideas: [Discussions](https://github.com/ofcskn/plugins/discussions). Bugs and requests: [issues](https://github.com/ofcskn/plugins/issues/new/choose). Everything else: [SUPPORT.md](SUPPORT.md).

## Agent Skills structure

A skill is a folder whose name is the skill's name, with a `SKILL.md` at its root:

```text
intent-to-report/
├── SKILL.md          required: YAML front matter + Markdown instructions
├── references/       optional: detail loaded only when needed
├── scripts/          optional: executable helpers
└── assets/           optional: templates, images, data
```

`SKILL.md` starts with YAML front matter:

```markdown
---
name: intent-to-report            # 1-64 chars: lowercase letters, digits, single hyphens; equals the folder name
description: What the skill does and when to use it.   # 1-1024 chars; the host matches requests against it
license: MIT                      # optional
metadata:                         # optional string map
  author: ofcskn
  version: "1.0.0"
---

# Instructions in Markdown
```

Hosts use **progressive disclosure**. At start-up they read only each skill's `name` and `description`. They load the body of `SKILL.md` when a task matches, and they load files in `references/`, `scripts/` or `assets/` only when the instructions point to them. A short description that names both the capability and its triggers is therefore what decides whether a skill is ever used.

## Repository layout

```text
.
├── .claude-plugin/marketplace.json      Claude Code marketplace (catalogue of every plugin)
├── .agents/plugins/marketplace.json     Codex marketplace
├── plugins/
│   └── <group>/                         a theme, e.g. intent
│       └── <plugin>/
│           ├── .claude-plugin/plugin.json
│           ├── .codex-plugin/plugin.json
│           ├── .antigravity-plugin/plugin.json
│           ├── chainabit-plugin.json
│           ├── assets/logo.svg
│           ├── hooks/hooks.json             optional, Claude Code only
│           ├── README.md
│           └── skills/<skill>/
│               ├── SKILL.md
│               ├── references/          optional, loaded on demand
│               └── scripts/             optional, offline helpers
├── scripts/
│   ├── validate.mjs                     checks skills, manifests and marketplaces
│   └── install-skills.mjs               copies skills into an Agent Skills folder
├── AGENTS.md                            rules for people and agents changing this repository
└── LICENSE                              MIT
```

## Contributing

Found a gap? [Open an issue](https://github.com/ofcskn/plugins/issues/new/choose). Have a fix or a new skill? Send a pull request; good first issues are [labelled here](https://github.com/ofcskn/plugins/labels/good%20first%20issue).

Start with [CONTRIBUTING.md](CONTRIBUTING.md): issue, then a branch named `ofcskn/ofcskn-<issue>-<description>`, then a pull request with `Closes #<issue>`, squash-merged. Issues use forms (bug, feature or skill request); questions go to Discussions; security reports go through [SECURITY.md](SECURITY.md). Behaviour is governed by the [code of conduct](CODE_OF_CONDUCT.md).

`main` is protected by rulesets: pull requests only, squash merge only, linear history, no force-push or deletion, and the checks `validate`, `pr-title`, `pr-checks` and `gitleaks` must pass. Three scheduled routines help maintain the hub: one opens at most a few well-scoped improvement issues, one implements them as **draft** pull requests and reviews open pull requests, and one merges the repository owner's pull requests when every condition in [AGENTS.md](AGENTS.md) holds (checks green, review clean, 60 minutes old, no `hold` label, no workflow, script or policy file changed). Pull requests from forks and other accounts, and pull requests that touch protected paths, are merged by a maintainer.

## Validate

```shellscript
node scripts/validate.mjs                                 # this repository's own checks
claude plugin validate plugins/intent/intent-kit          # Claude Code
agy plugin validate plugins/intent/intent-kit             # Antigravity
chainabit plugins add plugins/intent/intent-kit --to local   # Chainabit: shows the package; installs nothing without --confirm-install
```

## License

[MIT](LICENSE) © 2026 ofcskn
