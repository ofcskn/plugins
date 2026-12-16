#!/usr/bin/env node
// Writes the files a repository is missing. Never overwrites a file. Dry run unless --write.
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, loadRepo, githubInfo, detectApps, detectStack, detectModel, workflows, resolveSha, run, otherHooks, sectorOf, MODELS, CONFIG_PATH } from './lib.mjs';
import { audit } from './audit.mjs';

const HELP = `Usage: node fix.mjs [--write] [--dir <repo>] [--sector <id>] [--model <id>] [--app <a,b>] [--only <check,...>]
                   [--with release-please,labeler] [--pin] [--license <key> --holder <name>] [--contact <channel>]

Creates the missing files that audit.mjs reports with fix kind "file". Existing files are left alone.

  --write    write the files (default: list what would happen)
  --only     limit to these check ids
  --with     add optional file sets: release-please, labeler. The labeler uses pull_request_target,
             which public repositories block until an Actions policy allows it
  --pin      rewrite tag references in existing workflows to commit SHAs
  --license  GitHub licence key chosen by the owner (mit, apache-2.0, gpl-3.0, ...), with --holder
  --contact  enforcement contact for the Contributor Covenant code of conduct
  --offline  no GitHub calls (workflows that need a SHA lookup are reported as blocked)

Exit codes: 0 done, 2 usage or runtime error.`;

const flags = parseArgs(process.argv.slice(2));
if (flags.help) { console.log(HELP); process.exit(0); }

const TEMPLATES = fileURLToPath(new URL('../assets/templates/', import.meta.url));
const repo = loadRepo(flags.dir);
const github = githubInfo(repo, flags.offline);
const { model } = detectModel(repo, flags.model, github, flags.sector);
const { apps } = detectApps(repo, flags.app);
const stack = detectStack(repo);
const originHead = repo.isGit ? repo.git('symbolic-ref', '--short', 'refs/remotes/origin/HEAD').stdout.replace(/^origin\//, '') : '';
const defaultBranch = MODELS[model].promotion ? 'main' : github?.default_branch ?? (originHead || MODELS[model].base);
const base = MODELS[model].promotion ? MODELS[model].base : defaultBranch;
const extras = new Set(typeof flags.with === 'string' ? flags.with.split(',') : []);
const report = audit({ ...flags, model, app: apps.join(',') });
const failing = new Set(report.checks.filter((c) => c.status === 'fail').map((c) => c.id));
const only = typeof flags.only === 'string' ? new Set(flags.only.split(',')) : null;
const wanted = (id) => failing.has(id) && (!only || only.has(id));
const owner = repo.remote?.owner ?? 'OWNER';
const vars = {
  APPS: apps.join('|'),
  APP: apps[0],
  BASE: base,
  DEFAULT_BRANCH: defaultBranch,
  // Human work branches are <app>/...: never let the cleanup match an app name.
  PREFIXES: ['claude', 'codex', 'agent', 'copilot', 'bot'].filter((prefix) => !apps.includes(prefix)).join('|'),
  MODEL: model,
  OWNER: owner,
  REPO: repo.remote?.repo ?? apps[0],
  REPO_URL: repo.remote ? `https://github.com/${repo.remote.nwo}` : 'https://github.com/OWNER/REPO',
};

const planned = [];
const blocked = [];

function render(text) {
  const missing = [];
  const out = text
    .replace(/\{\{pin:([\w./-]+)@([\w.-]+)\}\}/g, (all, action, ref) => {
      const sha = flags.offline ? null : resolveSha(action, ref);
      if (!sha) { missing.push(`${action}@${ref}`); return all; }
      return `${action}@${sha} # ${ref}`;
    })
    .replace(/(?<!\$)\{\{([A-Z_]+)\}\}/g, (all, name) => vars[name] ?? all);
  return { out, missing };
}

function emit(target, content, mode) {
  if (existsSync(join(repo.root, target))) return;
  const { out, missing } = render(content);
  if (missing.length) { blocked.push(`${target}: could not resolve the commit SHA of ${missing.join(', ')}`); return; }
  planned.push({ target, out, mode });
}
const fromTemplate = (template, target, mode) => emit(target, readFileSync(join(TEMPLATES, template), 'utf8'), mode);

// One entry per check id: the files that make it pass.
const FILES = {
  'contributing': [['CONTRIBUTING.md', 'CONTRIBUTING.md']],
  'security-policy': [['SECURITY.md', 'SECURITY.md']],
  'agents-md': [['AGENTS.md', 'AGENTS.md']],
  'issue-forms': [['github/ISSUE_TEMPLATE/bug_report.yml', '.github/ISSUE_TEMPLATE/bug_report.yml'], ['github/ISSUE_TEMPLATE/feature_request.yml', '.github/ISSUE_TEMPLATE/feature_request.yml']],
  'issue-blank-off': [['github/ISSUE_TEMPLATE/config.yml', '.github/ISSUE_TEMPLATE/config.yml']],
  'labels': [['github/labels.yml', '.github/labels.yml'], ['github/workflows/labels.yml', '.github/workflows/labels.yml']],
  'stale': [['github/workflows/stale.yml', '.github/workflows/stale.yml']],
  'pr-template': [['github/pull_request_template.md', '.github/pull_request_template.md']],
  'pr-title-check': [['github/workflows/pr-title.yml', '.github/workflows/pr-title.yml']],
  'branch-name-check': [['github/workflows/pr-checks.yml', '.github/workflows/pr-checks.yml']],
  'stale-branches': [['github/workflows/stale-branches.yml', '.github/workflows/stale-branches.yml']],
  'secret-scan': [['github/workflows/gitleaks.yml', '.github/workflows/gitleaks.yml']],
};

for (const [id, files] of Object.entries(FILES)) {
  if (!wanted(id)) continue;
  const before = planned.length;
  const stopped = blocked.length;
  for (const [from, to] of files) fromTemplate(from, to);
  // All files of one check or none: half of a set would make the next audit pass.
  if (blocked.length > stopped) planned.length = before;
}

if (wanted('config')) emit(CONFIG_PATH, `${JSON.stringify({ sector: typeof flags.sector === 'string' ? flags.sector : sectorOf(model), model, apps, base }, null, 2)}\n`);
if (wanted('commit-hook')) {
  const managed = otherHooks(repo);
  if (managed && !managed.startsWith('hooks in .git')) blocked.push(`.githooks/commit-msg: add the Conventional Commits check to ${managed} instead`);
  else fromTemplate('githooks/commit-msg', '.githooks/commit-msg', 0o755);
}
// GitHub does not accept an organization name as a code owner: that needs a team chosen by a person.
if (wanted('codeowners')) {
  if (github?.owner?.type === 'User') emit('.github/CODEOWNERS', '* @{{OWNER}}\n');
  else blocked.push('.github/CODEOWNERS: name a team or user (the owner is an organization, or unknown without GitHub access)');
}

if (extras.has('labeler') && wanted('path-labeler')) {
  fromTemplate('github/workflows/labeler.yml', '.github/workflows/labeler.yml');
  const dirs = [...new Set(repo.files.filter((f) => f.includes('/') && !f.startsWith('.')).map((f) => f.split('/')[0]))].slice(0, 8);
  const areas = [['docs', ['**/*.md']], ['ci', ['.github/**']], ...dirs.filter((d) => d !== 'docs').map((d) => [d, [`${d}/**`]])];
  blocked.push('labeler: a public repository runs it only after an Actions policy allows pull_request_target (Settings, Actions, Policies)');
  emit('.github/labeler.yml', areas.map(([name, globs]) => `'area:${name}':\n  - changed-files:\n      - any-glob-to-any-file: [${globs.map((g) => `'${g}'`).join(', ')}]\n`).join(''));
}

if (wanted('dependency-updates')) {
  const ecosystems = { ...stack.ecosystems };
  if (workflows(repo).length || planned.some((p) => p.target.startsWith('.github/workflows/'))) ecosystems['github-actions'] = ['/'];
  const blocks = Object.entries(ecosystems).map(([name, dirs]) => [
    `  - package-ecosystem: ${name}`,
    dirs.length === 1 ? `    directory: "${dirs[0]}"` : `    directories: [${dirs.map((d) => `"${d}"`).join(', ')}]`,
    '    schedule:\n      interval: weekly',
    ...(base === 'main' ? [] : [`    target-branch: ${base}`]),
    `    commit-message:\n      prefix: "${name === 'github-actions' ? 'ci' : 'chore'}"`,
    '    groups:\n      minor-and-patch:\n        update-types: [minor, patch]',
  ].join('\n'));
  if (blocks.length) emit('.github/dependabot.yml', `version: 2\nupdates:\n${blocks.join('\n')}\n`);
}

if (extras.has('release-please')) {
  vars.RELEASE_TYPE = stack.ecosystems.npm?.includes('/') ? 'node' : stack.ecosystems.cargo?.includes('/') ? 'rust' : stack.ecosystems.pip?.includes('/') ? 'python' : stack.ecosystems.gomod?.includes('/') ? 'go' : 'simple';
  fromTemplate('github/workflows/release-please.yml', '.github/workflows/release-please.yml');
}

if (typeof flags.license === 'string') {
  const body = /^[\w.-]+$/.test(flags.license) ? run('gh', ['api', `licenses/${flags.license}`, '--jq', '.body']) : { ok: false };
  if (!body.ok) blocked.push(`LICENSE: unknown licence key "${flags.license}" or GitHub unreachable`);
  else if (/\[(year|fullname)\]/.test(body.stdout) && typeof flags.holder !== 'string') blocked.push('LICENSE: this licence needs --holder <name>');
  else emit('LICENSE', `${body.stdout.replaceAll('[year]', String(new Date().getFullYear())).replaceAll('[fullname]', String(flags.holder ?? ''))}\n`);
}
if (typeof flags.contact === 'string') {
  const body = run('gh', ['api', 'codes_of_conduct/contributor_covenant', '--jq', '.body']);
  if (!body.ok) blocked.push('CODE_OF_CONDUCT.md: GitHub unreachable');
  else emit('CODE_OF_CONDUCT.md', `${body.stdout.replaceAll('[INSERT CONTACT METHOD]', flags.contact)}\n`);
}

for (const file of planned) {
  if (flags.write) {
    const path = join(repo.root, file.target);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, file.out, { flag: 'wx' });
    if (file.mode) chmodSync(path, file.mode);
  }
  console.log(`${flags.write ? 'created' : 'would create'}  ${file.target}`);
}

if (flags.pin) {
  for (const flow of workflows(repo)) {
    let changed = 0;
    const next = flow.text.replace(/^(\s*(?:-\s*)?uses:\s*)(['"]?)([\w.-]+\/[\w./-]+)@([^\s'"#]+)\2([ \t]*#.*)?$/gm, (line, lead, quote, action, ref) => {
      if (/^[0-9a-f]{40}$/.test(ref)) return line;
      const sha = flags.offline ? null : resolveSha(action, ref);
      if (!sha) { blocked.push(`${flow.path}: could not resolve ${action}@${ref}`); return line; }
      changed += 1;
      return `${lead}${action}@${sha} # ${ref}`;
    });
    if (!changed) continue;
    if (flags.write) writeFileSync(join(repo.root, flow.path), next);
    console.log(`${flags.write ? 'pinned' : 'would pin'}   ${changed} action(s) in ${flow.path}`);
  }
}

for (const reason of blocked) console.log(`blocked  ${reason}`);
if (!planned.length && !flags.pin) console.log('Nothing to create.');
if (!flags.write) console.log('\nDry run. Add --write to apply.');
else console.log('\nReview the diff. AGENTS.md and CONTRIBUTING.md contain TODO lines for you to fill from the repository.');
