# Contributing

Thanks for helping. Contributions are made under the [MIT licence](LICENSE). Read [AGENTS.md](AGENTS.md) for the repository rules; this file is the short path from idea to merged pull request.

## Flow: issue → branch → pull request → merge

1. **Open or find an issue** (bug, feature or skill request). Start from the intent: the outcome you need and how to tell it is done. Questions go to Discussions.
2. **Create a branch** named `ofcskn/ofcskn-<issue number>-<short-description>`, from an up-to-date `main`. Lowercase letters, digits and hyphens only. Example: `ofcskn/ofcskn-12-fix-codex-marketplace-path`.
3. **Make one focused change.** Follow the [Agent Skills specification](https://agentskills.io/specification) and the rules in AGENTS.md.
4. **Run the checks locally:** `node scripts/validate.mjs`.
5. **Commit with Conventional Commits:** `feat(intent-kit): add intent-to-risk`, `fix: correct codex marketplace path`, `docs: clarify install`. Allowed types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`.
6. **Open a pull request** to `main` using the template. The title is a Conventional Commit and the description contains `Closes #<issue>`; the issue closes when the pull request merges.
7. **Merge:** pull requests are squash-merged, one commit per pull request, after the required checks pass. `main` is never pushed to directly and its history is never rewritten.

## Local setup

```shellscript
git config core.hooksPath .githooks     # commit-msg (Conventional Commits) and pre-commit (validate)
git config fetch.prune true             # drop local references to deleted remote branches
```

After a pull request merges, delete your local branch: `git branch -D <branch>` (a squash merge leaves the branch commits unreachable, so `-d` refuses).

## Good first issues

Issues labelled `good first issue` are small and well scoped. `help wanted` marks work where contributions are especially welcome.

## Automated agents

Scheduled agents propose issues (label `agent:auto`), open draft pull requests, and review pull requests. A third routine merges pull requests of the repository owner account once every condition in [AGENTS.md](AGENTS.md) holds; pull requests that touch workflows, scripts or policy files are always merged by a maintainer. Add the label `hold` to keep a pull request from being merged automatically.

## Privacy

Never commit secrets, personal data, private file paths or content copied from private projects. Cite primary sources by link; do not copy articles.
