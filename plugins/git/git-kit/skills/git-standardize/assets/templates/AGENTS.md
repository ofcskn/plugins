# Rules for coding agents and contributors

## Project

TODO: what this repository is, its main folders and how they fit together.

## Commands

TODO: the exact install, run, lint, typecheck and test commands.

## Git

- Open or find an issue first. Branch from an up-to-date `{{BASE}}`: `<app>/<app>-<issue>-<description>` with `<app>` in `{{APPS}}`.
- Conventional Commits. One pull request, one squash-merged commit.
- Never merge `{{BASE}}` into a branch; rebase. Never push to `{{BASE}}` directly or rewrite its history.
- The pull request title is a Conventional Commit and the description has `Closes #<issue>`.
- Do not commit secrets, personal data or private paths.
