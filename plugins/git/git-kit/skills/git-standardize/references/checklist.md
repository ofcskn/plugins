# Checklist: what "standard" means

Audit ids in the last column. `manual` items need the agent's judgement or the owner's decision.

## 1. Documentation and community files

| Item | Standard | Ids |
|------|----------|-----|
| README | Problem solved, install and use in 30 seconds, architecture summary, licence | `readme` |
| Licence | The owner chooses MIT, Apache-2.0, GPL-3.0 or another | `license` |
| Contributing, code of conduct, security | Branch and test steps; Contributor Covenant; private reporting channel | `contributing`, `code-of-conduct`, `security-policy` |
| Agent instructions | One `AGENTS.md` with layout, commands and git rules; no copies | `agents-md` |

## 2. Issues

| Item | Standard | Ids |
|------|----------|-----|
| Forms | YAML bug and feature forms with acceptance criteria; blank issues off; questions to Discussions | `issue-forms`, `issue-blank-off` |
| Labels | `type:*`, `priority:*`, `good first issue`, `agent:ready`, synced from a file | `labels` |
| Auto close | `Closes #<issue>` in every pull request | `pr-template`, `pr-template-closes`, `branch-name-check` |
| Stale cleanup | `actions/stale` with exemptions | `stale` |

## 3. Commits and local setup

| Item | Standard | Ids |
|------|----------|-----|
| Conventional Commits | A `commit-msg` hook. A plain `.githooks` script needs nothing installed; Node projects may prefer commitlint with husky or lefthook and lint-staged | `commit-hook`, `hooks-enabled` |
| Prune | `fetch.prune true` | `fetch-prune` |

## 4. Pull requests and the default branch

| Item | Standard | Ids |
|------|----------|-----|
| Protection | Pull requests only, no force push or deletion, linear history where the model allows, required lint, typecheck and test checks | `protect-*`, `linear-history`, `required-checks`, `ci` |
| Merging | Squash only, delete head branches, squash title from the pull request title | `merge-methods`, `delete-head-branch`, `squash-title` |
| Automation | Title check, CODEOWNERS, pull request template; a path labeler is opt-in (`--with labeler`) because public repositories block its `pull_request_target` trigger until an Actions policy allows it | `pr-title-check`, `path-labeler`, `codeowners` |
| Dependencies | Grouped Dependabot or Renovate updates, one of the two | `dependency-updates` |
| Abandoned branches | Weekly report of old agent branches without a pull request; deletion is opt-in | `stale-branches` |

## 5. Versions and releases

Semantic versioning, `v*` tags that cannot be moved (`semver-tags`, `protect-tags`), and an automated changelog (`release-automation`):

| Situation | Tool |
|-----------|------|
| One package, CLI or app; a person approves the release | release-please (`fix.mjs --with release-please`), or git-cliff for the changelog alone |
| Monorepo of packages | Changesets |
| Releases with no approval step | semantic-release |

release-please creates lightweight tags. If releases need signed or annotated tags, tag by hand or in your own workflow instead.

Publishing is manual to set up, because it uses credentials: npm with provenance (prefer [trusted publishing](https://docs.npmjs.com/trusted-publishers) over a long-lived token), GoReleaser or cargo-dist for Go and Rust binaries, `tauri-apps/tauri-action` for Tauri installers.

## 6. Supply chain

| Item | Standard | Ids |
|------|----------|-----|
| Secrets | Push protection on GitHub, the gitleaks binary in CI, none tracked | `secret-scanning`, `push-protection`, `secret-scan`, `tracked-secrets` |
| Vulnerabilities | Dependabot alerts, private reporting | `dependabot-alerts`, `private-reporting` |
| Static analysis | CodeQL default setup or a workflow | `code-scanning` |
| Workflows | Read-only default token, a `permissions` block in each file, actions pinned to a SHA, no pull request code under `pull_request_target` | `token-default`, `workflow-permissions`, `actions-pinned`, `pull-request-target` |

Private repositories need paid GitHub products for secret scanning and code scanning. Report those as not available instead of failing on them.

## Primary sources

- [Secure use of GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use)
- [Creating rulesets through the REST API](https://docs.github.com/en/rest/repos/rules)
- [release-please-action](https://github.com/googleapis/release-please-action)
- [Conventional Commits](https://www.conventionalcommits.org/), [Semantic Versioning](https://semver.org/)
