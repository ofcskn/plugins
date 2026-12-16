# Branching models

Choose by how the product ships, not by team habit. The person chooses the sector; the repository's files only suggest one.

| Sector id | Product type | Models, default first |
|-----------|--------------|-----------------------|
| `saas` | SaaS, web or API product | `trunk` |
| `ai-agents` | AI or autonomous agent repository | `trunk-queue`, `trunk` |
| `app` | Desktop or mobile application | `gitlab-flow` |
| `open-source` | Open source library or CLI | `github-flow` |
| `regulated` | Banking, defence or embedded system | `release-branches`, `gitflow` |

| Model id | Fits | Why | Branches | Merge rules |
|----------|------|-----|----------|-------------|
| `trunk` | SaaS, web and API services | One live environment, frequent deploys | `main` and short work branches | Squash, linear history |
| `trunk-queue` | Repositories with many parallel pull requests, often from agents | A queue tests each pull request against the ones ahead of it | `main`, merge queue | Squash through the queue |
| `gitlab-flow` | Desktop and mobile apps | Store review or packaging batches changes into releases | work branches into `dev`, `dev` into `main`, tags on `main` | Squash into `dev`; merge commit from `dev` to `main` |
| `github-flow` | Open source libraries and CLI tools | Contributors expect to open pull requests against `main` | `main` and version tags | Squash, linear history |
| `gitflow` | Regulated products that stabilise each release before shipping | Integration and release stabilisation are separate | `dev`, `release/x.y`, `main` | Squash into `dev`; merge commits into `main` |
| `release-branches` | Banking, defence, embedded, any product with old versions in the field | Old releases still get security fixes | `main` and `release/x.y` | Squash; fixes land on `main` first, then are cherry-picked |

## Constraints that change the choice

- **Merge queue** exists only for public repositories owned by an organization, and for private ones on GitHub Enterprise Cloud. On a personal account use `trunk`. Required workflows need the `merge_group` trigger. See [managing a merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue).
- **Squash between long-lived branches** makes merged commits reappear and conflict again. So `dev` to `main` uses a merge commit, and `main` cannot require linear history. See [about merge methods](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/about-merge-methods-on-github).
- **Rulesets** on a private repository need a paid plan. See [about rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets).

- **Issues close only on the default branch.** With `dev` in front, `Closes #<issue>` lines go in the promotion pull request, so an issue closes when the change ships.
- **"Up to date before merging" deadlocks a promotion.** `dev` is always behind `main` by the last merge commit, so that setting stays off on `main`.

## Work branch names

`<app>/<app>-<issue>-<description>`, lowercase letters, digits and hyphens. One app per repository by default; a monorepo lists its apps in `.github/git-kit.json`:

```json
{ "sector": "saas", "model": "trunk", "apps": ["web", "mobile"], "base": "main" }
```
