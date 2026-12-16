#!/usr/bin/env node
// Plans and applies GitHub and local git settings. Prints the plan; changes nothing without
// --apply --confirm <owner/repo>. Saves the previous settings before changing them.
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs, loadRepo, githubInfo, detectModel, ghGet, run, MODELS } from './lib.mjs';
import { audit } from './audit.mjs';

const HELP = `Usage: node github.mjs [--dir <repo>] [--sector <id>] [--model <id>] [--only <step,...>] [--skip <step,...>]
                      [--merge-queue] [--apply --confirm <owner/repo>]

Without --apply it prints the steps and their API calls. --confirm must name the origin repository.
Required status checks include only checks that have already reported on recent pull requests,
so a ruleset can never wait for a check that does not exist. Run again after the first pull request.

Exit codes: 0 done, 1 a step failed, 2 usage or runtime error.`;

const flags = parseArgs(process.argv.slice(2));
if (flags.help) { console.log(HELP); process.exit(0); }

const repo = loadRepo(flags.dir);
if (!repo.remote) { console.error('github: no GitHub origin remote'); process.exit(2); }
const github = githubInfo(repo, false);
if (!github) { console.error('github: cannot read the repository. Check: gh auth status'); process.exit(2); }
const { model } = detectModel(repo, flags.model, github, flags.sector);
const report = audit({ ...flags, model });
const fails = (id) => report.checks.some((c) => c.id === id && c.status === 'fail');
const nwo = repo.remote.nwo;
const base = github.default_branch;
const promotion = Boolean(MODELS[model].promotion);

const steps = [];
const notes = [];
const api = (id, why, method, path, body) => steps.push({ id, why, command: 'gh', args: ['api', '-X', method, path, ...(body ? ['--input', '-'] : [])], body });
const local = (id, why, args) => steps.push({ id, why, command: 'git', args: ['-C', repo.root, ...args] });

if (fails('hooks-enabled') || (repo.files.includes('.githooks/commit-msg') && repo.git('config', 'core.hooksPath').stdout === '')) local('hooks-enabled', 'run the repository hooks in this clone', ['config', 'core.hooksPath', '.githooks']);
if (fails('fetch-prune')) local('fetch-prune', 'drop references to deleted remote branches', ['config', 'fetch.prune', 'true']);

if (!github.permissions?.admin) notes.push('You do not have admin rights on this repository: only local steps are listed.');
else {
  if (fails('dev-branch')) {
    const head = ghGet(`repos/${nwo}/git/ref/heads/${base}`).data?.object?.sha;
    if (head) api('dev-branch', `create dev from ${base}`, 'POST', `repos/${nwo}/git/refs`, { ref: 'refs/heads/dev', sha: head });
  }
  if (['merge-methods', 'delete-head-branch', 'squash-title'].some(fails)) {
    api('merge-settings', promotion ? 'squash into dev, merge commit from dev to main, delete merged branches' : 'squash merge only, delete merged branches', 'PATCH', `repos/${nwo}`, {
      allow_squash_merge: true,
      allow_merge_commit: promotion,
      allow_rebase_merge: false,
      // GitHub keeps a protected branch. On a private repository the ruleset may be unavailable,
      // and automatic deletion would then remove dev after a promotion pull request.
      delete_branch_on_merge: !(promotion && github.private),
      squash_merge_commit_title: 'PR_TITLE',
    });
  }

  // Checks that have reported on recent pull requests, as { context } entries.
  const seen = run('gh', ['pr', 'list', '-R', nwo, '--state', 'all', '--limit', '10', '--json', 'statusCheckRollup', '--jq', '[.[].statusCheckRollup[] | select((.conclusion // .state) == "SUCCESS") | .name // .context] | unique']);
  const observed = seen.ok ? JSON.parse(seen.stdout || '[]') : [];
  const checks = observed.filter((name) => !/(deploy|release|preview|stale|^label$|^sync$)/i.test(name));

  const sets = ghGet(`repos/${nwo}/rulesets`);
  const existing = new Set((sets.data ?? []).map((set) => set.name));
  const upsert = (id, why, name, body) => {
    const current = (sets.data ?? []).find((set) => set.name === name);
    api(id, why, current ? 'PUT' : 'POST', current ? `repos/${nwo}/rulesets/${current.id}` : `repos/${nwo}/rulesets`, body);
  };
  // strict = the branch must be up to date. Never on main in a promotion model: dev is always behind
  // main by the last merge commit and could not be updated through its own squash-only rules.
  const branchRules = (methods, linear, queue, strict = !queue) => [
    { type: 'deletion' },
    { type: 'non_fast_forward' },
    ...(linear ? [{ type: 'required_linear_history' }] : []),
    // Zero approvals: a solo maintainer cannot approve their own pull request.
    { type: 'pull_request', parameters: { required_approving_review_count: 0, dismiss_stale_reviews_on_push: true, require_code_owner_review: false, require_last_push_approval: false, required_review_thread_resolution: true, allowed_merge_methods: methods } },
    ...(checks.length ? [{ type: 'required_status_checks', parameters: { strict_required_status_checks_policy: strict, do_not_enforce_on_create: true, required_status_checks: checks.map((context) => ({ context })) } }] : []),
    ...(queue ? [{ type: 'merge_queue', parameters: { check_response_timeout_minutes: 60, grouping_strategy: 'ALLGREEN', max_entries_to_build: 5, max_entries_to_merge: 5, merge_method: 'SQUASH', min_entries_to_merge: 1, min_entries_to_merge_wait_minutes: 5 } }] : []),
  ];
  const ruleset = (name, include, rules, target = 'branch') => ({ name, target, enforcement: 'active', conditions: { ref_name: { include, exclude: [] } }, rules });

  let queue = false;
  if (flags['merge-queue'] || model === 'trunk-queue') {
    if (github.owner.type !== 'Organization') notes.push('Merge queue is not available on a personal-account repository; skipped.');
    else if (report.checks.some((c) => c.id === 'merge-group' && c.status === 'fail')) notes.push('Merge queue skipped: add the merge_group trigger to the required workflows first.');
    else queue = true;
  }

  const protection = ['protect-pull-request', 'protect-force-push', 'protect-deletion', 'linear-history', 'required-checks'].some(fails);
  if (protection || queue) {
    if (github.private) notes.push('Private repository: rulesets need GitHub Pro, Team or Enterprise. On the Free plan these steps fail.');
    if (!checks.length) notes.push('No successful pull request check found yet: the ruleset is planned without required checks. Run again after the first pull request.');
    else notes.push(`Required checks: ${checks.join(', ')}. Remove any that does not run on every pull request (path filters block merging).`);
    if (existing.size && !existing.has('git-kit-main')) notes.push(`Existing rulesets (${[...existing].join(', ')}) stay as they are; rules add up.`);
    upsert('protect-main', `protect ${base}: pull requests only, no force push or deletion`, 'git-kit-main', ruleset('git-kit-main', ['~DEFAULT_BRANCH'], branchRules([promotion ? 'merge' : 'squash'], !promotion, queue && !promotion, !promotion && !queue)));
    if (promotion) upsert('protect-dev', 'protect dev: squash pull requests, linear history', 'git-kit-dev', ruleset('git-kit-dev', ['refs/heads/dev'], branchRules(['squash'], true, queue)));
    if (MODELS[model].maintenance) upsert('protect-release', 'protect release/* maintenance branches', 'git-kit-release', ruleset('git-kit-release', ['refs/heads/release/*'], branchRules(['squash'], true, false)));
  }
  if (fails('protect-tags')) upsert('protect-tags', 'release tags v* cannot be moved or deleted', 'git-kit-tags', ruleset('git-kit-tags', ['refs/tags/v*'], [{ type: 'deletion' }, { type: 'non_fast_forward' }, { type: 'update' }], 'tag'));

  if (fails('secret-scanning') || fails('push-protection')) {
    if (github.private) notes.push('Private repository: secret scanning needs GitHub Secret Protection (paid).');
    api('secret-scanning', 'secret scanning and push protection', 'PATCH', `repos/${nwo}`, { security_and_analysis: { secret_scanning: { status: 'enabled' }, secret_scanning_push_protection: { status: 'enabled' } } });
  }
  if (fails('dependabot-alerts')) {
    api('dependabot-alerts', 'vulnerable dependency alerts', 'PUT', `repos/${nwo}/vulnerability-alerts`);
    api('dependabot-fixes', 'automatic security update pull requests', 'PUT', `repos/${nwo}/automated-security-fixes`);
  }
  if (fails('private-reporting')) api('private-reporting', 'private vulnerability reporting', 'PUT', `repos/${nwo}/private-vulnerability-reporting`);
  if (fails('code-scanning')) {
    if (github.private) notes.push('Private repository: code scanning needs GitHub Code Security (paid).');
    api('code-scanning', 'CodeQL default setup', 'PATCH', `repos/${nwo}/code-scanning/default-setup`, { state: 'configured' });
  }
  if (fails('token-default')) api('token-default', 'GITHUB_TOKEN is read-only unless a workflow asks for more', 'PUT', `repos/${nwo}/actions/permissions/workflow`, { default_workflow_permissions: 'read' });
  if (repo.files.includes('.github/workflows/release-please.yml')) notes.push('release-please needs "Allow GitHub Actions to create and approve pull requests" and, for CI on its pull requests, a RELEASE_PLEASE_TOKEN secret. Both are yours to set.');
}

const list = (value) => (typeof value === 'string' ? new Set(value.split(',')) : null);
const only = list(flags.only);
const skip = list(flags.skip) ?? new Set();
const selected = steps.filter((step) => (!only || only.has(step.id)) && !skip.has(step.id));

console.log(`GitHub settings plan for ${nwo} (${MODELS[model].label})\n`);
for (const step of selected) {
  console.log(`${step.id.padEnd(18)} ${step.why}\n${' '.repeat(19)}${step.command} ${step.args.join(' ')}`);
  if (step.body) console.log(`${' '.repeat(19)}${JSON.stringify(step.body)}`);
}
if (!selected.length) console.log('Nothing to change.');
for (const note of notes) console.log(`\nnote: ${note}`);

if (!flags.apply) { if (selected.length) console.log(`\nDry run. To apply: --apply --confirm ${nwo}`); process.exit(0); }
if (flags.confirm !== nwo) { console.error(`\ngithub: --apply needs --confirm ${nwo}`); process.exit(2); }

if (selected.some((step) => step.command === 'gh')) {
  // --git-common-dir, because .git is a file in a linked worktree.
  const backup = join(resolve(repo.root, repo.git('rev-parse', '--git-common-dir').stdout), `git-kit-backup-${Date.now()}.json`);
  writeFileSync(backup, JSON.stringify({
    repository: github,
    rulesets: (ghGet(`repos/${nwo}/rulesets`).data ?? []).map((set) => ghGet(`repos/${nwo}/rulesets/${set.id}`).data),
    workflowPermissions: ghGet(`repos/${nwo}/actions/permissions/workflow`).data,
  }, null, 2), { mode: 0o600 });
  console.log(`\nPrevious settings saved to ${backup}`);
}

let failed = 0;
for (const step of selected) {
  const result = run(step.command, step.args, step.body ? { input: JSON.stringify(step.body) } : {});
  if (result.ok) console.log(`done    ${step.id}`);
  else { failed += 1; console.log(`failed  ${step.id}: ${(result.stderr || result.stdout).split('\n')[0]}`); }
}
process.exit(failed ? 1 : 0);
