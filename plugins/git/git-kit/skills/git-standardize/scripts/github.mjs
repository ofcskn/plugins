#!/usr/bin/env node
// Plans and applies GitHub and local git settings. Prints the plan; changes nothing without
// --apply --confirm <owner/repo>. Saves the previous settings before changing them.
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs, loadRepo, githubInfo, detectModel, ghGet, run, workflows, protection, otherHooks, longLivedBranches, mergeCommitBlockers, MODELS } from './lib.mjs';
import { audit } from './audit.mjs';

const HELP = `Usage: node github.mjs [--dir <repo>] [--sector <id>] [--model <id>] [--only <step,...>] [--skip <step,...>]
                      [--checks <name,...>|none] [--merge-queue] [--apply --confirm <owner/repo>]

Without --apply it prints the steps and their API calls. --confirm must name the origin repository.

Required status checks default to what succeeded on the latest merged pull request into each branch,
limited to current pull_request workflows without path filters. --checks names them instead.
An existing git-kit ruleset is extended: its checks, approvals and bypass list are never removed.

Exit codes: 0 done, 1 a step failed or was held back, 2 usage or runtime error.`;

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
const { promotion, maintenance } = MODELS[model];

const steps = [];
const notes = [];
const api = (id, why, method, path, body, guard) => steps.push({ id, why, command: 'gh', args: ['api', '-X', method, path, ...(body ? ['--input', '-'] : [])], body, guard });
const local = (id, why, args) => steps.push({ id, why, command: 'git', args: ['-C', repo.root, ...args] });

const hooks = otherHooks(repo);
if (repo.files.includes('.githooks/commit-msg') && repo.git('config', 'core.hooksPath').stdout !== '.githooks') {
  if (hooks) notes.push(`core.hooksPath left as it is: ${hooks} would stop running. Call .githooks/commit-msg from that setup instead.`);
  else local('hooks-enabled', 'run the repository hooks in this clone', ['config', 'core.hooksPath', '.githooks']);
}
if (fails('fetch-prune')) local('fetch-prune', 'drop references to deleted remote branches', ['config', 'fetch.prune', 'true']);

/** Checks that reported success recently on pull requests into a branch, safe to require. */
function observedChecks(branch) {
  const result = run('gh', ['pr', 'list', '-R', nwo, '--state', 'merged', '--base', branch, '--limit', '3', '--json', 'mergedAt,statusCheckRollup']);
  if (!result.ok) return null;
  const merged = JSON.parse(result.stdout || '[]').sort((a, b) => String(b.mergedAt).localeCompare(String(a.mergedAt)));
  if (!merged.length) return [];
  const flows = workflows(repo).map((flow) => ({ ...flow, name: /^name:\s*['"]?(.+?)['"]?\s*$/m.exec(flow.text)?.[1] ?? flow.path }));
  const succeeded = (pr) => (pr.statusCheckRollup ?? []).filter((c) => (c.conclusion ?? c.state) === 'SUCCESS').map((c) => ({ name: c.name ?? c.context, workflow: c.workflowName ?? '' }));
  const everywhere = (name) => merged.every((pr) => succeeded(pr).some((c) => c.name === name));
  const out = new Map();
  for (const check of succeeded(merged[0])) {
    if (/(deploy|release|preview|stale|^label$|^sync$)/i.test(check.name)) continue;
    const flow = flows.find((f) => f.name === check.workflow);
    // A GitHub Actions check must still come from a workflow that runs on every pull request.
    if (check.workflow && (!flow || !/\bpull_request\b/.test(flow.text) || /^\s+paths(-ignore)?:/m.test(flow.text))) continue;
    // Anything else must have reported on every recent pull request.
    if (!check.workflow && !everywhere(check.name)) continue;
    out.set(check.name, { context: check.name, flow });
  }
  return [...out.values()];
}

function rulesetSteps(sets) {
  const forced = typeof flags.checks === 'string' ? flags.checks.split(',').filter((c) => c && c !== 'none').map((context) => ({ context })) : null;
  const existingRelease = repo.git('for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin/release').stdout.split('\n').filter(Boolean)[0]?.replace(/^origin\//, '');
  const targets = longLivedBranches(model, base).map((branch) => ({
    id: branch === 'dev' ? 'protect-dev' : 'protect-main',
    name: branch === 'dev' ? 'git-kit-dev' : 'git-kit-main',
    branch,
    // In a promotion model main is named explicitly: the default branch may be dev.
    include: [promotion || branch === 'dev' ? `refs/heads/${branch}` : '~DEFAULT_BRANCH'],
    methods: [promotion && branch === 'main' ? 'merge' : 'squash'],
    linear: !(promotion && branch === 'main'),
  }));
  if (maintenance) targets.push({ id: 'protect-release', name: 'git-kit-release', branch: existingRelease, include: ['refs/heads/release/*'], methods: ['squash'], linear: true });

  for (const target of targets) {
    const observed = forced ?? (target.branch ? observedChecks(target.branch) : []);
    if (observed === null) { notes.push(`${target.id} not planned: cannot read merged pull requests, so required checks are unknown.`); continue; }

    let queue = (flags['merge-queue'] || model === 'trunk-queue') && !(promotion && target.branch === 'main') && target.id !== 'protect-release';
    if (queue && github.owner.type !== 'Organization') { notes.push('Merge queue is not available on a personal-account repository; skipped.'); queue = false; }
    if (queue) {
      const unready = observed.filter((c) => !c.flow || !/\bmerge_group\b/.test(c.flow.text)).map((c) => c.context);
      if (!observed.length || unready.length) {
        notes.push(`Merge queue skipped: every required check needs a workflow with the merge_group trigger (${unready.join(', ') || 'no checks found'}).`);
        queue = false;
      }
    }

    const current = sets.find((set) => set.name === target.name);
    const have = protection(nwo, target.branch ?? 'release/0.0');
    const wanted = ['deletion', 'non_fast_forward', 'pull_request', ...(target.linear ? ['required_linear_history'] : []), ...(observed.length ? ['required_status_checks'] : []), ...(queue ? ['merge_queue'] : [])];
    // main in a promotion model takes merge commits: rules that forbid them must go, not be kept.
    const takesMerges = target.methods.includes('merge');
    const foreign = takesMerges ? mergeCommitBlockers(nwo, target.branch, current?.id) : [];
    const stale = takesMerges && current !== undefined && mergeCommitBlockers(nwo, target.branch).length > foreign.length;
    if (foreign.length) notes.push(`${target.branch} cannot take a merge commit: ${foreign.join('; ')}. Remove that rule, or dev to main stays blocked.`);
    const covered = target.branch ? wanted.every((type) => have.types.has(type)) : Boolean(current);
    if (covered && !stale && !forced) continue;

    let old = {};
    if (current) {
      const detail = ghGet(`repos/${nwo}/rulesets/${current.id}`);
      if (!detail.ok) { notes.push(`${target.id} not planned: cannot read the existing ruleset ${target.name}.`); continue; }
      old = detail.data;
    }
    const oldRule = (type) => (old.rules ?? []).find((rule) => rule.type === type);
    const review = oldRule('pull_request')?.parameters ?? {};
    const contexts = new Map((oldRule('required_status_checks')?.parameters.required_status_checks ?? []).map((c) => [c.context, c]));
    for (const c of observed) if (!contexts.has(c.context)) contexts.set(c.context, { context: c.context });
    // "Up to date before merging" stays off on main in a promotion model: dev is always behind main
    // by the last merge commit and cannot be updated through its own squash-only rules.
    const strict = !(promotion && target.branch === 'main') && !queue;

    const rules = [
      { type: 'deletion' },
      { type: 'non_fast_forward' },
      ...(target.linear ? [{ type: 'required_linear_history' }] : []),
      // Zero approvals by default: a solo maintainer cannot approve their own pull request.
      { type: 'pull_request', parameters: {
        required_approving_review_count: review.required_approving_review_count ?? 0,
        dismiss_stale_reviews_on_push: true,
        require_code_owner_review: review.require_code_owner_review ?? false,
        require_last_push_approval: review.require_last_push_approval ?? false,
        required_review_thread_resolution: true,
        allowed_merge_methods: target.methods,
      } },
      ...(contexts.size ? [{ type: 'required_status_checks', parameters: { strict_required_status_checks_policy: strict, do_not_enforce_on_create: true, required_status_checks: [...contexts.values()] } }] : []),
      ...(queue ? [{ type: 'merge_queue', parameters: { check_response_timeout_minutes: 60, grouping_strategy: 'ALLGREEN', max_entries_to_build: 5, max_entries_to_merge: 5, merge_method: 'SQUASH', min_entries_to_merge: 1, min_entries_to_merge_wait_minutes: 5 } }] : []),
    ];
    const dropped = takesMerges ? ['required_linear_history', 'merge_queue'] : [];
    for (const rule of old.rules ?? []) if (!dropped.includes(rule.type) && !rules.some((r) => r.type === rule.type)) rules.push(rule);

    notes.push(contexts.size
      ? `${target.id} requires: ${[...contexts.keys()].join(', ')}. Change the list with --checks.`
      : `${target.id} has no required check yet: no merged pull request shows one. Run again after the first merge.`);
    const method = target.methods[0] === 'merge' ? 'allow_merge_commit' : 'allow_squash_merge';
    api(target.id, `protect ${target.id === 'protect-release' ? 'release/*' : target.branch}: pull requests only, no force push or deletion`,
      current ? 'PUT' : 'POST', current ? `repos/${nwo}/rulesets/${current.id}` : `repos/${nwo}/rulesets`,
      { name: target.name, target: 'branch', enforcement: 'active', bypass_actors: old.bypass_actors ?? [], conditions: { ref_name: { include: target.include, exclude: [] } }, rules },
      // A ruleset that allows only a method the repository has turned off would block every merge.
      () => {
        if (ghGet(`repos/${nwo}`).data?.[method] === false) return `the repository has ${method} off; apply merge-settings first`;
        return foreign.length ? `${foreign.join('; ')}: the branch would accept no merge at all` : null;
      });
  }
}

if (!github.permissions?.admin) notes.push('You do not have admin rights on this repository: only local steps are listed.');
else {
  const mainMissing = promotion && !ghGet(`repos/${nwo}/branches/main`).ok;
  if (mainMissing) notes.push(`${MODELS[model].label} needs a main branch. Create or rename it first; no branch, merge or ruleset step is planned.`);
  const devProtected = () => protection(nwo, 'dev').types.has('deletion');

  if (!mainMissing) {
    if (fails('dev-branch')) {
      const head = ghGet(`repos/${nwo}/git/ref/heads/main`).data?.object?.sha;
      if (head) api('dev-branch', 'create dev from main', 'POST', `repos/${nwo}/git/refs`, { ref: 'refs/heads/dev', sha: head });
    }
    const keepDev = promotion && !devProtected();
    if (['merge-methods', 'delete-head-branch', 'squash-title', 'dev-deletable'].some(fails)) {
      api('merge-settings', promotion ? 'squash into dev, merge commit from dev to main' : 'squash merge only, delete merged branches', 'PATCH', `repos/${nwo}`, {
        allow_squash_merge: true,
        allow_merge_commit: Boolean(promotion),
        allow_rebase_merge: false,
        // Off until dev cannot be deleted, or the first promotion would delete it.
        delete_branch_on_merge: !keepDev,
        squash_merge_commit_title: 'PR_TITLE',
      });
    }

    const sets = ghGet(`repos/${nwo}/rulesets`);
    if (!sets.ok) notes.push('Rulesets unreadable: none planned.');
    else {
      if (github.private) notes.push('Private repository: rulesets need GitHub Pro, Team or Enterprise. On the Free plan those steps fail.');
      rulesetSteps(sets.data);
      // v*.*.* and not v*, so that moving major tags such as v1 keep working.
      if (fails('protect-tags') && !sets.data.some((set) => set.name === 'git-kit-tags')) {
        api('protect-tags', 'release tags v1.2.3 cannot be moved or deleted', 'POST', `repos/${nwo}/rulesets`,
          { name: 'git-kit-tags', target: 'tag', enforcement: 'active', conditions: { ref_name: { include: ['refs/tags/v*.*.*'], exclude: [] } }, rules: [{ type: 'deletion' }, { type: 'non_fast_forward' }, { type: 'update' }] });
      }
    }
    if (keepDev) {
      api('delete-head-branch', 'delete merged branches, once dev is protected', 'PATCH', `repos/${nwo}`, { delete_branch_on_merge: true },
        () => (devProtected() ? null : 'dev is not protected, so automatic deletion would remove it'));
    }
  }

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
for (const note of new Set(notes)) console.log(`\nnote: ${note}`);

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
  const held = step.guard?.();
  if (held) { failed += 1; console.log(`held    ${step.id}: ${held}`); continue; }
  const result = run(step.command, step.args, step.body ? { input: JSON.stringify(step.body) } : {});
  if (result.ok) console.log(`done    ${step.id}`);
  else { failed += 1; console.log(`failed  ${step.id}: ${(result.stderr || result.stdout).split('\n')[0]}`); }
}
process.exit(failed ? 1 : 0);
