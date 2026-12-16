#!/usr/bin/env node
// Read-only audit of a repository's git operations. Writes nothing and changes nothing.
import { parseArgs, loadRepo, githubInfo, detectApps, detectStack, detectModel, workflows, unpinned, ghGet, protection, otherHooks, longLivedBranches, mergeCommitBlockers, sectorOf, MODELS, SECTORS, CONFIG_PATH } from './lib.mjs';
import { pathToFileURL } from 'node:url';

const HELP = `Usage: node audit.mjs [--dir <repo>] [--sector <id>] [--model <id>] [--app <a,b>] [--offline] [--json] [--strict]

Audits the git setup of a repository: community files, issue and pull request flow, hooks,
branch protection, releases and supply chain. Read-only.

  --dir      repository to audit (default: current directory)
  --sector   ${Object.keys(SECTORS).join(' | ')}
  --model    ${Object.keys(MODELS).join(' | ')} (default: detected)
  --app      app names for <app>/<app>-<issue>-<description> branches (default: detected)
  --offline  skip GitHub settings (no gh calls)
  --json     machine-readable report
  --strict   exit 1 when an error-level check fails

Exit codes: 0 report produced, 1 --strict failure, 2 usage or runtime error.
Fix kinds: file (fix.mjs), pin (fix.mjs --pin), setting (github.mjs), manual (a person or the agent).`;

export function audit(flags) {
  const repo = loadRepo(flags.dir);
  const github = githubInfo(repo, flags.offline);
  const model = detectModel(repo, flags.model, github, flags.sector);
  const apps = detectApps(repo, flags.app);
  const stack = detectStack(repo);
  const flows = workflows(repo);
  const checks = [];
  const add = (id, level, ok, fix, detail) => checks.push({ id, level, status: ok === null ? 'skip' : ok ? 'pass' : 'fail', fix, detail });
  const has = (pattern) => repo.files.some((file) => pattern.test(file));
  const inFlows = (pattern) => flows.some((flow) => pattern.test(flow.text));
  const doc = (name) => has(new RegExp(`^(\\.github/|docs/)?${name}(\\.(md|txt|rst))?$`, 'i'));

  add('git-repository', 'error', repo.isGit, 'manual', 'not a git repository: run git init');
  add('github-remote', 'warn', Boolean(repo.remote), 'manual', 'no GitHub origin remote; settings cannot be checked or applied');
  add('config', 'warn', has(/^\.github\/git-kit\.json$/), 'file', `record the model and app names in ${CONFIG_PATH}`);

  // Community files
  add('readme', 'error', doc('README'), 'manual', 'no README: problem solved, quick start, architecture, licence');
  add('license', github?.private ? 'info' : 'error', has(/^(LICEN[CS]E|COPYING)(\.\w+)?$/i), 'manual', 'no LICENSE: the owner chooses it (fix.mjs --license <key> --holder <name>)');
  add('contributing', 'warn', doc('CONTRIBUTING'), 'file', 'no CONTRIBUTING.md');
  add('code-of-conduct', 'info', doc('CODE_OF_CONDUCT'), 'manual', 'no code of conduct (fix.mjs --contact <channel>)');
  add('security-policy', 'warn', doc('SECURITY'), 'file', 'no SECURITY.md with a private reporting channel');
  add('agents-md', 'warn', has(/^(AGENTS|CLAUDE)\.md$/), 'file', 'no AGENTS.md for coding agents');

  // Issues and pull requests
  add('issue-forms', 'warn', has(/^\.github\/ISSUE_TEMPLATE\/(?!config\.).+\.ya?ml$/), 'file', 'no structured issue forms');
  const issueConfig = repo.read('.github/ISSUE_TEMPLATE/config.yml');
  add('issue-blank-off', 'info', /blank_issues_enabled:\s*false/.test(issueConfig), 'file', 'blank issues are still allowed');
  add('labels', 'info', has(/^\.github\/labels\.ya?ml$/), 'file', 'no label taxonomy in the repository');
  add('stale', 'info', inFlows(/actions\/stale@/), 'file', 'no stale issue and pull request cleanup');
  const template = repo.files.find((file) => /^(\.github\/|docs\/)?pull_request_template\.md$/i.test(file));
  add('pr-template', 'warn', Boolean(template), 'file', 'no pull request template');
  if (template) add('pr-template-closes', 'warn', /(closes|fixes|resolves)\s+#/i.test(repo.read(template)), 'manual', `${template} does not ask for "Closes #<issue>"`);
  add('pr-title-check', 'warn', inFlows(/action-semantic-pull-request@|commitlint/), 'file', 'pull request titles are not checked for Conventional Commits');
  add('branch-name-check', 'warn', inFlows(/head_ref/) && inFlows(/\(closes\|fixes\|resolves\)|closingIssuesReferences/i), 'file', `branch name <app>/<app>-<issue>-<description> and issue link are not checked (apps: ${apps.apps.join(', ')})`);
  add('path-labeler', 'info', inFlows(/actions\/labeler@/), 'manual', 'pull requests are not labelled by changed path (fix.mjs --with labeler)');
  add('codeowners', 'info', has(/^(\.github\/|docs\/)?CODEOWNERS$/), 'file', 'no CODEOWNERS');
  add('dependency-updates', 'warn', has(/^(\.github\/dependabot\.ya?ml|(\.github\/)?renovate\.json5?|\.renovaterc.*)$/), 'file', 'no dependency update automation');
  add('stale-branches', 'info', inFlows(/stale[- ]branch/i), 'file', 'no cleanup of abandoned agent and bot branches');

  // Commits and local setup
  const hooks = has(/^(\.githooks\/commit-msg|lefthook\.ya?ml|\.lefthook\.ya?ml|\.husky\/commit-msg)$/);
  const managed = otherHooks(repo);
  add('commit-hook', 'warn', hooks, managed ? 'manual' : 'file', managed ? `no commit-msg check: add it to ${managed}` : 'no commit-msg hook for Conventional Commits');
  if (repo.isGit) {
    const hooksPath = repo.git('config', 'core.hooksPath').stdout;
    if (has(/^\.githooks\//)) add('hooks-enabled', 'warn', hooksPath === '.githooks', otherHooks(repo) ? 'manual' : 'setting', otherHooks(repo) ? `.githooks is not used and ${otherHooks(repo)} is: join them by hand` : 'this clone does not run .githooks (git config core.hooksPath .githooks)');
    add('fetch-prune', 'info', repo.git('config', 'fetch.prune').stdout === 'true', 'setting', 'deleted remote branches stay locally (git config fetch.prune true)');
    add('gitignore', 'warn', has(/^\.gitignore$/), 'manual', 'no .gitignore');
    const secrets = repo.tracked.filter((file) => /(^|\/)(\.env(\.(?!example|sample|template|dist)[\w.-]+)?|id_(rsa|ed25519)|[^/]*\.(pem|p12|pfx|keystore|jks)|credentials\.json|service-account[^/]*\.json)$/.test(file));
    add('tracked-secrets', 'error', secrets.length === 0, 'manual', `files that look like secrets are tracked: ${secrets.slice(0, 5).join(', ')}. Rotate first, then remove`);
    const tags = repo.git('tag', '--list').stdout.split('\n').filter(Boolean);
    const odd = tags.filter((tag) => !/(^|[@/-])v?\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/.test(tag));
    add('semver-tags', 'info', odd.length === 0, 'manual', `tags that are not semantic versions: ${odd.slice(0, 5).join(', ')}`);
  }

  // CI, releases, supply chain
  const ci = flows.filter((flow) => /^\s*pull_request\s*:|^on:.*\bpull_request\b/m.test(flow.text) && /\b(test|lint|typecheck|build|check|validate|ci)\b/i.test(flow.path + flow.text));
  add('ci', 'error', ci.some((flow) => !/(pr-title|pr-checks|labeler|gitleaks|codeql)/.test(flow.path)), 'manual', 'no lint, typecheck or test workflow on pull requests');
  const queueAvailable = github?.owner?.type !== 'User';
  if (model.model === 'trunk-queue' && queueAvailable) add('merge-group', 'error', ci.every((flow) => /merge_group/.test(flow.text)) && ci.length > 0, 'manual', 'required workflows need the merge_group trigger or the queue never finishes');
  add('release-automation', model.model === 'trunk' ? 'info' : 'warn', inFlows(/release-please|semantic-release|changesets\/action|goreleaser|gh release create|tauri-action|cargo[- ]dist|npm publish/), 'manual', 'no automated release (fix.mjs --with release-please)');
  add('secret-scan', 'warn', inFlows(/gitleaks|trufflehog/i), 'file', 'no secret scan in CI');
  if (flows.length) {
    const open = flows.filter((flow) => !/^permissions:/m.test(flow.text)).map((flow) => flow.path);
    add('workflow-permissions', 'error', open.length === 0, 'manual', `no top-level permissions block: ${open.join(', ')}`);
    const loose = flows.flatMap((flow) => unpinned(flow.text).map((use) => `${use.action}@${use.ref}`));
    add('actions-pinned', 'error', loose.length === 0, 'pin', `actions not pinned to a commit SHA: ${[...new Set(loose)].slice(0, 8).join(', ')}`);
    const risky = flows.filter((flow) => /pull_request_target/.test(flow.text) && /github\.event\.pull_request\.head\.(sha|ref)/.test(flow.text) && /actions\/checkout/.test(flow.text)).map((flow) => flow.path);
    add('pull-request-target', 'error', risky.length === 0, 'manual', `pull_request_target checks out pull request code: ${risky.join(', ')}`);
  }

  if (github) remoteChecks(repo, github, model.model, inFlows, add);
  else add('github-settings', 'warn', null, 'setting', flags.offline ? 'skipped (--offline)' : 'GitHub settings unreadable: check gh auth status and the origin remote');

  const failed = checks.filter((check) => check.status === 'fail');
  return {
    repository: repo.remote?.nwo ?? repo.root,
    visibility: github ? (github.private ? 'private' : 'public') : 'unknown',
    ownerType: github?.owner?.type ?? 'unknown',
    model: { ...model, label: MODELS[model.model].label, base: MODELS[model.model].base },
    // Nobody has chosen yet: the skill asks the person, with the detected sector first.
    needsChoice: model.source === 'detected',
    sector: typeof flags.sector === 'string' ? flags.sector : repo.config.sector ?? sectorOf(model.model),
    sectorOptions: Object.entries(SECTORS).map(([id, value]) => ({ id, ...value })),
    apps,
    ecosystems: stack.ecosystems,
    summary: { pass: checks.filter((c) => c.status === 'pass').length, fail: failed.length, skip: checks.filter((c) => c.status === 'skip').length, errors: failed.filter((c) => c.level === 'error').length },
    checks,
  };
}

function remoteChecks(repo, github, model, inFlows, add) {
  const nwo = repo.remote.nwo;
  const base = github.default_branch;
  const promotion = Boolean(MODELS[model].promotion);
  add('default-branch', 'warn', base === 'main', 'manual', `default branch is ${base}, not main`);
  if (promotion) add('dev-branch', 'warn', ghGet(`repos/${nwo}/branches/dev`).ok, 'setting', `${MODELS[model].label} needs a dev branch`);
  // Admin-only fields are absent for readers: report "skip", never a false failure.
  const admin = github.permissions?.admin ? true : null;
  const flag = (value) => (admin ? value : null);
  add('merge-methods', 'warn', flag(github.allow_squash_merge && !github.allow_rebase_merge && github.allow_merge_commit === promotion), 'setting', promotion ? 'allow squash (into dev) and merge commits (dev to main), not rebase' : 'allow squash merge only');
  add('delete-head-branch', 'warn', flag(github.delete_branch_on_merge === true), 'setting', 'merged branches are not deleted');
  add('squash-title', 'info', flag(github.squash_merge_commit_title === 'PR_TITLE'), 'setting', 'squash commit title does not come from the pull request title');

  const branches = longLivedBranches(model, base).map((name) => ({ name, ...protection(nwo, name) }));
  const every = (id, level, type, subset, what) => {
    const bad = subset.filter((b) => !b.types.has(type)).map((b) => b.name);
    add(id, level, subset.every((b) => b.ok) ? bad.length === 0 : null, 'setting', `${what} on: ${bad.join(', ')}`);
  };
  every('protect-pull-request', 'error', 'pull_request', branches, 'direct pushes are allowed');
  every('protect-force-push', 'error', 'non_fast_forward', branches, 'force pushes are allowed');
  every('protect-deletion', 'warn', 'deletion', branches, 'deletion is allowed');
  every('linear-history', 'info', 'required_linear_history', branches.filter((b) => !(promotion && b.name === 'main')), 'linear history is not required');
  every('required-checks', 'error', 'required_status_checks', branches, 'a pull request can merge with failing or missing checks');
  if (model === 'trunk-queue' && github.owner.type !== 'User') every('merge-queue', 'info', 'merge_queue', branches, 'no merge queue');
  if (promotion) {
    const dev = branches.find((b) => b.name === 'dev');
    const blockers = mergeCommitBlockers(nwo, 'main');
    add('promotion-mergeable', 'error', blockers.length === 0, 'setting', `dev cannot be merged into main: ${blockers.join('; ')}`);
    add('dev-deletable', 'error', flag(!(github.delete_branch_on_merge && !dev.types.has('deletion'))), 'setting', 'the next dev to main merge deletes dev: protect it or turn automatic branch deletion off');
  }
  if (MODELS[model].maintenance) {
    const release = repo.git('for-each-ref', '--format=%(refname:short)', 'refs/remotes/origin/release').stdout.split('\n').filter(Boolean)[0]?.replace(/^origin\//, '');
    const covered = release ? protection(nwo, release).types.has('pull_request') : null;
    add('protect-release', 'warn', covered, 'setting', `${release} is not protected`);
  }

  const sets = ghGet(`repos/${nwo}/rulesets`);
  add('protect-tags', 'info', sets.ok ? sets.data.some((set) => set.target === 'tag' && set.enforcement === 'active') : null, 'setting', 'release tags can be moved or deleted');

  const security = github.security_and_analysis;
  add('secret-scanning', github.private ? 'info' : 'error', security ? security.secret_scanning?.status === 'enabled' : null, 'setting', 'secret scanning is off');
  add('push-protection', github.private ? 'info' : 'error', security ? security.secret_scanning_push_protection?.status === 'enabled' : null, 'setting', 'push protection is off');
  add('dependabot-alerts', 'warn', flag(Boolean(admin) && ghGet(`repos/${nwo}/vulnerability-alerts`).ok), 'setting', 'Dependabot alerts are off');
  if (!github.private) add('private-reporting', 'warn', flag(Boolean(admin) && ghGet(`repos/${nwo}/private-vulnerability-reporting`).data?.enabled === true), 'setting', 'private vulnerability reporting is off');
  const defaultSetup = ghGet(`repos/${nwo}/code-scanning/default-setup`);
  add('code-scanning', 'warn', inFlows(/codeql-action|semgrep/i) || (defaultSetup.ok ? defaultSetup.data?.state === 'configured' : null), 'setting', 'no code scanning');
  const actions = ghGet(`repos/${nwo}/actions/permissions/workflow`);
  add('token-default', 'warn', actions.ok ? actions.data.default_workflow_permissions === 'read' : null, 'setting', 'GITHUB_TOKEN defaults to write');
}

export function render(report) {
  const lines = [
    `Repository  ${report.repository} (${report.visibility}, owner: ${report.ownerType})`,
    `Model       ${report.model.label} [${report.model.model}], ${report.model.source}${report.model.signals.length ? `: ${report.model.signals.join(', ')}` : ''}`,
    ...(report.model.model === 'trunk-queue' && report.ownerType === 'User' ? ['Note        merge queue needs an organization repository: this behaves as trunk-based'] : []),
    ...(report.needsChoice ? [`Choose      not confirmed yet. Detected sector: ${report.sector}. Options: ${report.sectorOptions.map((o) => o.id).join(', ')}`] : []),
    `Branches    <app>/<app>-<issue>-<description>, app: ${report.apps.apps.join(', ')} (${report.apps.source})`,
    `Result      ${report.summary.pass} pass, ${report.summary.fail} fail (${report.summary.errors} error), ${report.summary.skip} skipped`,
    '',
  ];
  const order = { error: 0, warn: 1, info: 2 };
  const failed = report.checks.filter((c) => c.status === 'fail').sort((a, b) => order[a.level] - order[b.level]);
  for (const check of failed) lines.push(`${check.level.padEnd(5)} [${check.fix.padEnd(7)}] ${check.id.padEnd(22)} ${check.detail}`);
  if (!failed.length) lines.push('No failing checks.');
  const skipped = report.checks.filter((c) => c.status === 'skip');
  if (skipped.length) lines.push('', `Not checked: ${skipped.map((c) => c.id).join(', ')}`);
  return lines.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help) { console.log(HELP); process.exit(0); }
  try {
    const report = audit(flags);
    console.log(flags.json ? JSON.stringify(report, null, 2) : render(report));
    process.exit(flags.strict && report.summary.errors ? 1 : 0);
  } catch (error) {
    console.error(`audit: ${error.message}`);
    process.exit(2);
  }
}
