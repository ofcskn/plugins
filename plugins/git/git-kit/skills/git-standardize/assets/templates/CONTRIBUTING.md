# Contributing

## Flow: issue → branch → pull request → merge

1. Open or find an issue. Say the outcome you need and how to tell it is done.
2. Branch from an up-to-date `{{BASE}}`: `<app>/<app>-<issue>-<description>`, where `<app>` is one of `{{APPS}}`.
   Lowercase letters, digits and hyphens only. Example: `{{APP}}/{{APP}}-12-fix-login-redirect`.
3. Make one focused change and run the checks.
4. Commit with [Conventional Commits](https://www.conventionalcommits.org/): `feat: ...`, `fix: ...`, `docs: ...`.
5. Rebase on `{{BASE}}` instead of merging it into your branch.
6. Open a pull request into `{{BASE}}`. The title is a Conventional Commit and the description has `Closes #<issue>`.
7. Pull requests are squash-merged after the required checks pass.

## Checks

TODO: list the exact install, lint, typecheck and test commands of this repository.

## Local setup

```shellscript
git config core.hooksPath .githooks     # Conventional Commits check
git config fetch.prune true             # drop references to deleted remote branches
```
