# Worked example: intent-to-spec

An invented subject: a CSV export for a synthetic invoicing app.

```markdown
# Spec: CSV export of invoices

**Problem:** Accountants copy invoice lists by hand each month (about 40 minutes per account, per the synthetic support log).
**Outcome:** An accountant downloads a month of invoices in one step · **Success criteria:** C1 export in one click; C2 export under 10 s for 5,000 invoices

## Behaviour
The user picks a month and selects "Export CSV". The file downloads. An empty month shows "No invoices in this period" and no file is produced.

## Requirements
| ID | Requirement | Level | Serves criterion |
|----|-------------|-------|------------------|
| R1 | The export contains one row per invoice in the chosen month | must | C1 |
| R2 | The export completes in 10 s or less for 5,000 invoices | must | C2 |
| R3 | The file opens in common spreadsheet tools without re-encoding | should | C1 |

## Acceptance tests
- R1: Given 3 invoices in March and 2 in April, when March is exported, then the file has a header and exactly 3 rows.
- R2: Given 5,000 invoices, when exported, then the download starts within 10 s.
- R1 failure path: Given a month with no invoices, when "Export CSV" is selected, then no file is produced and the empty-period message appears.

## Edge cases
- An invoice whose customer name contains a comma or a line break is quoted correctly.

## Non-functional
- Performance: 10 s at 5,000 invoices · Security/privacy: only the signed-in account's invoices

## Non-goals
- Export to formats other than CSV.

## Open decisions
| Decision | Options | Default | Decider |
|----------|---------|---------|---------|
| Column set | Core columns only; all columns | Core columns only | Product owner |
```
