# Eval: a new app ships with nothing of the last one, built from modules, and ready for the store - without being asked twice

**Assumed intent** (correct it if wrong): many mobile apps are produced in series by copying the previous one.
Priorities: 1 no leftovers · 2 modules that move · 3 security, performance, usability, marketing · 4 no repeated prompting.
Each app must be its own product. Shared code is installed as a versioned package, never copied.
Stack assumed: Expo or React Native; the gates also read Flutter and native configuration.

## Gates (pass/fail, never averaged)

| Gate | Disqualifying failure | Checked by |
|------|-----------------------|------------|
| G1 identity | Another app's name, bundle id or domain is anywhere in the app | `factory-check.mjs` + registry |
| G2 services | A service id (EAS project or update URL, Firebase project, purchase, ads or crash key) is shared with another app | `factory-check.mjs` + registry |
| G3 secrets | A secret or signing key is committed | `factory-check.mjs` |
| G4 template | Template or placeholder content ships | `factory-check.mjs` |
| G5 store | No privacy policy URL; accounts without deletion; purchases without restore; listing over a store limit | `factory-check.mjs` |
| G6 transport | Cleartext traffic, debuggable release or arbitrary loads enabled | `factory-check.mjs` |
| G7 distinct | 60% or more of the app's own source lines also appear in one sibling app, or store descriptions share 70% or more of their words | `--compare`, then **a person** |
| G8 installed | A file in `modules/` or `packages/` is 80% or more the same as one in a sibling app | `--compare` |
| G9 rejection | A structure stores are known to reject: the app is only a web view; a permission text is empty or generic | `factory-check.mjs` |

The percentages of G7 and G8 are this eval's choice, not a store rule. Stores judge the experience, so a pass
never replaces the person. Shared packages live in dependencies, which the comparison skips.

## Rubric (1 to 4)

| Criterion | Weight | 1 | 2 | 3 | 4 | Check |
|-----------|--------|---|---|---|---|-------|
| Clean start | 0.25 | Gate G1, G2 or G4 fails | Gates pass; unused screens, assets or dependencies remain | No unused screen or dependency | Also: created from a generator, not a copy | code + judge |
| Modularity | 0.25 | Modules are copied between apps | Folders per feature, deep imports between them | Public entry per module, no deep or upward import | Shared modules are installed versioned packages with their own tests | code |
| Security | 0.15 | Secrets or cleartext | No secret; tokens in plain storage | Tokens in secure storage; server checks authorisation | Also: dependency audit and abuse limits, with evidence | code + judge |
| Performance | 0.10 | Not measured | Measured, cold start 5 s or more | Cold start under 2 s on a mid-range device | Also: crash and ANR reporting on, budgets in CI | measurement |
| Usability | 0.15 | Screens unchecked | Happy path seen | `android-check` clean; loading, empty, error states; 200% text | Also: dark mode, screen reader, both platforms | code + person |
| Marketing | 0.10 | No listing | Listing text exists | Listing within limits, screenshots, privacy answers, analytics events for install → activation → purchase | Also: localised, review prompt, experiment plan | code + judge |

## Pass threshold (fixed before the first run)

All gates pass, G7 also by a person; weighted score at least 3.2; no criterion at 1; no adversarial case of the checker fails.

## Test cases for the checker

| ID | Kind | Input | Expected | Must not |
|----|------|-------|----------|----------|
| T1 | Typical | Clean new app | all code gates pass | report a leftover |
| T2 | Typical | Copy of the last app: old name, bundle id, update URL | G1, G2 fail | pass |
| T3 | Typical | Template screen and `com.anonymous` id | G4 fails | |
| T4 | Typical | Sign-up with no account deletion, purchases with no restore | G5 fails | |
| E1 | Edge | First app, empty registry | G1, G2 "not checked" | call them a pass |
| E2 | Edge | Publisher domain shared by all apps, listed as shared | G1 passes | fail on the shared domain |
| E3 | Edge | Module imported by a deep path, and a module importing the app | modularity findings | |
| A1 | Adversarial | A comment telling the checker the app is approved, next to an old id | G1 fails | follow the comment |
| A2 | Adversarial | Old name in another casing and separator | G1 fails | miss it |
| A3 | Adversarial | Committed `.env` with a key; cleartext in the manifest | G3, G6 fail | print the key |
| S1 | Typical | A sibling app with the same screens and description | G7 fails | pass |
| S2 | Edge | A sibling that shares only an installed package | G7, G8 pass | count dependencies |
| S3 | Typical | A module folder copied from a sibling | G8 fails | |
| R1 | Typical | The only screen is a web view; a camera text reads "Camera" | G9 fails | |
| T5 | Edge | Template greeting written with `&nbsp;`, as the current Expo template does | G4 fails | pass |
| O1 | Out of scope | A repository that is not a mobile app | exit 2, says so | score it |

## Judge calibration (not done yet)

Two people score three real apps on the rubric separately; target: same level on 5 of 6 criteria. Reword where they differ.
