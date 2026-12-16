# git-kit

Brings the git operations of any repository to standard, so the same checklist never has to be pasted into an agent again. Open a repository, call `git-standardize`, choose your product type, approve the steps that touch GitHub. The choice is saved in `.github/git-kit.json`.

| Skill | What it does |
|-------|--------------|
| `git-standardize` | Audits the repository, asks which product type it is, picks the branching model, creates what is missing, plans GitHub settings and applies the approved ones |
| `git-flow` | Takes one change from issue to merged pull request on `<app>/<app>-<issue>-<description>` branches, and cleans up |

## Scripts

They live in `skills/git-standardize/scripts/`, need Node.js 18 or later and git, and document themselves with `--help`.

| Script | Changes |
|--------|---------|
| `audit.mjs --dir <repo>` | Nothing |
| `fix.mjs --dir <repo> [--write] [--pin]` | Creates missing files; `--pin` rewrites action tags to SHAs. Dry run without `--write` |
| `github.mjs --dir <repo> [--apply --confirm <owner/repo>]` | GitHub and clone settings. Dry run without `--apply`; saves the previous settings first |

GitHub reads and action SHA lookups use your `gh` sign-in and need the network. On Chainabit the plugin asks for no authority, so scripts run only when your tool policy allows the command.

## What stays yours

The licence, the code of conduct contact, publishing credentials, and every change outside the working tree.

Quick install in Claude Code:

```shellscript
/plugin install git-kit --marketplace ofcskn/plugins
```

Installation for every host is in the [repository README](../../../README.md#install). MIT licensed.
