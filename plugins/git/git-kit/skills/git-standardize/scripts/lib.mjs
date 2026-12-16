// Shared helpers for audit.mjs, fix.mjs and github.mjs. Node.js 18+, no dependencies.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

// promotion: work merges into dev, and dev is promoted to main with a merge commit.
// maintenance: release/x.y branches stay alive and are protected.
export const MODELS = {
  trunk: { label: 'Trunk-based (main)', base: 'main' },
  'trunk-queue': { label: 'Trunk-based with merge queue', base: 'main' },
  'github-flow': { label: 'GitHub flow (main and tags)', base: 'main' },
  'gitlab-flow': { label: 'GitLab flow (dev to main)', base: 'dev', promotion: true },
  'release-branches': { label: 'Release branches (main and release/x.y)', base: 'main', maintenance: true },
  gitflow: { label: 'Gitflow (dev, main and release/x.y)', base: 'dev', promotion: true, maintenance: true },
};

// The product types a person chooses from. The first model is the default.
export const SECTORS = {
  saas: { label: 'SaaS, web or API product', why: 'one live environment, many deploys', models: ['trunk'] },
  'ai-agents': { label: 'AI or autonomous agent repository', why: 'many parallel pull requests; a queue prevents broken merges', models: ['trunk-queue', 'trunk'] },
  app: { label: 'Desktop or mobile application', why: 'store review or packaging batches changes into releases', models: ['gitlab-flow'] },
  'open-source': { label: 'Open source library or CLI', why: 'outside contributors open pull requests against main', models: ['github-flow'] },
  regulated: { label: 'Banking, defence or embedded system', why: 'old versions in the field still get security fixes', models: ['release-branches', 'gitflow'] },
};

export const CONFIG_PATH = '.github/git-kit.json';

export function parseArgs(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (!argv[i].startsWith('--')) continue;
    const key = argv[i].slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) flags[key] = true;
    else { flags[key] = next; i += 1; }
  }
  return flags;
}

export function run(command, args, options = {}) {
  try {
    const stdout = execFileSync(command, args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 32 * 1024 * 1024, timeout: 60000, ...options });
    return { ok: true, stdout: stdout.trim() };
  } catch (error) {
    return { ok: false, stdout: String(error.stdout ?? '').trim(), stderr: String(error.stderr ?? error.message).trim() };
  }
}

/** Read-only GitHub API call. Returns { ok, data, error }. */
export function ghGet(path) {
  const result = run('gh', ['api', path]);
  if (!result.ok) return { ok: false, data: null, error: result.stderr };
  try { return { ok: true, data: result.stdout ? JSON.parse(result.stdout) : null }; }
  catch { return { ok: true, data: result.stdout }; }
}

export function slug(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'app';
}

const SKIP = new Set(['.git', 'node_modules', 'target', 'dist', 'build', 'vendor', '.venv', '__pycache__']);
function walk(root, dir = '', out = []) {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const path = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) walk(root, path, out);
    else out.push(path);
    if (out.length > 20000) break;
  }
  return out;
}

export function loadRepo(dirFlag) {
  const start = resolve(typeof dirFlag === 'string' ? dirFlag : '.');
  const top = run('git', ['-C', start, 'rev-parse', '--show-toplevel']);
  const root = top.ok ? top.stdout : start;
  const git = (...args) => run('git', ['-C', root, ...args]);
  // Files git would see: tracked and new ones, never ignored ones.
  const listed = top.ok ? git('ls-files', '-z', '--cached', '--others', '--exclude-standard') : { ok: false };
  const files = (listed.ok ? listed.stdout.split('\0').filter(Boolean) : walk(root)).filter((file) => existsSync(join(root, file)));
  const tracked = top.ok ? git('ls-files', '-z').stdout.split('\0').filter(Boolean) : [];
  const read = (path) => { try { return readFileSync(join(root, path), 'utf8'); } catch { return ''; } };
  let config = {};
  if (existsSync(join(root, CONFIG_PATH))) {
    try { config = JSON.parse(read(CONFIG_PATH)); }
    catch (error) { throw new Error(`${CONFIG_PATH} is not valid JSON: ${error.message}`); }
  }
  const remoteUrl = top.ok ? git('remote', 'get-url', 'origin').stdout : '';
  const match = /github\.com[:/]+([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(remoteUrl);
  return { root, isGit: top.ok, git, files, tracked, read, config, remote: match ? { owner: match[1], repo: match[2], nwo: `${match[1]}/${match[2]}` } : null };
}

export function githubInfo(repo, offline) {
  if (offline || !repo.remote) return null;
  const info = ghGet(`repos/${repo.remote.nwo}`);
  return info.ok ? info.data : null;
}

/** App names used in <app>/<app>-<issue>-<description>: config, then branch history, then the repository name. */
export function detectApps(repo, flag) {
  if (typeof flag === 'string') return { apps: flag.split(',').map(slug), source: '--app' };
  const configured = repo.config.apps ?? (repo.config.app ? [repo.config.app] : null);
  if (configured?.length) return { apps: configured.map(slug), source: CONFIG_PATH };
  const names = repo.isGit ? repo.git('for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes').stdout : '';
  const merged = repo.isGit ? repo.git('log', '-200', '--format=%s%n%D').stdout : '';
  const counts = new Map();
  for (const found of `${names}\n${merged}`.matchAll(/(?:^|\/|\s)([a-z0-9][a-z0-9-]*)\/\1-\d+-[a-z0-9-]+/gm)) {
    counts.set(found[1], (counts.get(found[1]) ?? 0) + 1);
  }
  if (counts.size) return { apps: [...counts].sort((a, b) => b[1] - a[1]).map(([name]) => name), source: 'existing branches' };
  return { apps: [slug(repo.remote?.repo ?? basename(repo.root))], source: 'repository name' };
}

export function detectStack(repo) {
  const has = (pattern) => repo.files.some((file) => pattern.test(file));
  const manifests = (name) => repo.files.filter((file) => file === name || file.endsWith(`/${name}`))
    .filter((file) => !/(^|\/)(node_modules|vendor|fixtures|examples|test|tests)\//.test(file))
    .map((file) => `/${file.split('/').slice(0, -1).join('/')}`);
  const ecosystems = {};
  const add = (ecosystem, dirs) => { if (dirs.length) ecosystems[ecosystem] = [...new Set([...(ecosystems[ecosystem] ?? []), ...dirs])].sort(); };
  add('npm', manifests('package.json'));
  add('cargo', manifests('Cargo.toml'));
  add('gomod', manifests('go.mod'));
  add('pip', [...manifests('pyproject.toml'), ...manifests('requirements.txt')]);
  add('bundler', manifests('Gemfile'));
  add('composer', manifests('composer.json'));
  add('gradle', [...manifests('build.gradle'), ...manifests('build.gradle.kts')]);
  add('maven', manifests('pom.xml'));
  add('pub', manifests('pubspec.yaml'));
  add('docker', manifests('Dockerfile'));
  const codeql = [];
  if (has(/\.(m?[jt]sx?|cjs)$/)) codeql.push('javascript-typescript');
  if (has(/\.py$/)) codeql.push('python');
  if (has(/\.go$/)) codeql.push('go');
  if (has(/\.rs$/)) codeql.push('rust');
  if (has(/\.rb$/)) codeql.push('ruby');
  return { ecosystems, codeql };
}

export function sectorOf(model) {
  return Object.keys(SECTORS).find((id) => SECTORS[id].models.includes(model));
}

/** source "detected" means nobody has chosen yet: the person should confirm it. */
export function detectModel(repo, flag, github, sectorFlag) {
  const sector = typeof sectorFlag === 'string' ? sectorFlag : typeof flag === 'string' ? undefined : repo.config.sector;
  if (sector && !SECTORS[sector]) throw new Error(`Unknown sector "${sector}". Use one of: ${Object.keys(SECTORS).join(', ')}`);
  if (typeof sectorFlag === 'string' && typeof flag !== 'string') {
    return { model: SECTORS[sector].models[0], source: '--sector', signals: [] };
  }
  const chosen = typeof flag === 'string' ? flag : repo.config.model;
  if (!chosen && sector) return { model: SECTORS[sector].models[0], source: CONFIG_PATH, signals: [] };
  if (chosen) {
    if (!MODELS[chosen]) throw new Error(`Unknown model "${chosen}". Use one of: ${Object.keys(MODELS).join(', ')}`);
    return { model: chosen, source: typeof flag === 'string' ? '--model' : CONFIG_PATH, signals: [] };
  }
  const has = (pattern) => repo.files.find((file) => pattern.test(file));
  const branches = repo.isGit ? repo.git('for-each-ref', '--format=%(refname:short)', 'refs/heads', 'refs/remotes').stdout.split('\n') : [];
  const pick = (model, signal) => ({ model, source: 'detected', signals: [signal] });

  const release = branches.find((name) => /(^|\/)release\/\d+(\.\d+)*$/.test(name));
  if (release) return pick('release-branches', `maintenance branch ${release}`);

  const app = has(/(^|\/)(tauri\.conf\.json5?|electron-builder\.(yml|json5?)|AndroidManifest\.xml)$|\.xcodeproj\//);
  if (app) return pick('gitlab-flow', `packaged application (${app})`);

  let pkg = {};
  try { pkg = JSON.parse(repo.read('package.json') || '{}'); } catch { /* reported by the project's own tools */ }
  if (pkg.devDependencies?.electron || pkg.dependencies?.electron) return pick('gitlab-flow', 'package.json depends on electron');

  const service = has(/(^|\/)(vercel\.json|netlify\.toml|fly\.toml|render\.yaml|wrangler\.(toml|jsonc?)|next\.config\.\w+|nuxt\.config\.\w+|svelte\.config\.\w+|compose\.ya?ml|docker-compose\.ya?ml)$/);
  const library = (pkg.name && !pkg.private && (pkg.exports || pkg.main || pkg.bin)) || /\[(lib|\[bin)\]/.test(repo.read('Cargo.toml')) || /\[build-system\]/.test(repo.read('pyproject.toml'));
  if (service && !library) return pick('trunk', `deployed service (${service})`);
  if (library) return pick('github-flow', 'publishable library or CLI package');

  if (has(/^(AGENTS\.md|CLAUDE\.md)$/) && github?.owner?.type === 'Organization' && !github.private) return pick('trunk-queue', 'agent repository owned by an organization');
  if (github && !github.private && has(/^LICEN[CS]E(\.\w+)?$/)) return pick('github-flow', 'public repository with a licence');
  return pick('trunk', 'no release, packaging or library signal');
}

export function workflows(repo) {
  return repo.files.filter((file) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(file)).map((path) => ({ path, text: repo.read(path) }));
}

/** Third-party `uses:` references that are not pinned to a full commit SHA. */
export function unpinned(text) {
  const out = [];
  for (const found of text.matchAll(/^\s*(?:-\s*)?uses:\s*['"]?([\w.-]+\/[\w./-]+)@([^\s'"#]+)/gm)) {
    if (!/^[0-9a-f]{40}$/.test(found[2])) out.push({ action: found[1], ref: found[2] });
  }
  return out;
}

const pins = new Map();
/** Resolves owner/repo[/path]@tag to the commit SHA the tag points at, or null. */
export function resolveSha(action, ref) {
  const repository = action.split('/').slice(0, 2).join('/');
  const key = `${repository}@${ref}`;
  if (!pins.has(key)) {
    const result = run('gh', ['api', `repos/${repository}/commits/${ref}`, '--jq', '.sha']);
    pins.set(key, result.ok && /^[0-9a-f]{40}$/.test(result.stdout) ? result.stdout : null);
  }
  return pins.get(key);
}

export function longLivedBranches(model, defaultBranch) {
  return MODELS[model].promotion ? ['main', 'dev'] : [defaultBranch];
}

/** Rule types that apply to a branch, from rulesets and from classic branch protection. */
export function protection(nwo, branch) {
  const rules = ghGet(`repos/${nwo}/rules/branches/${branch}`);
  const types = new Set(rules.ok ? rules.data.map((rule) => rule.type) : []);
  const classic = ghGet(`repos/${nwo}/branches/${branch}/protection`);
  if (classic.ok) {
    if (classic.data.required_pull_request_reviews) types.add('pull_request');
    if (classic.data.allow_force_pushes?.enabled === false) types.add('non_fast_forward');
    if (classic.data.allow_deletions?.enabled === false) types.add('deletion');
    if (classic.data.required_linear_history?.enabled) types.add('required_linear_history');
    if (classic.data.required_status_checks) types.add('required_status_checks');
  }
  return { ok: rules.ok, types };
}

/** The hook setup already in use, or null. Moving core.hooksPath would silently disable it. */
export function otherHooks(repo) {
  if (!repo.isGit) return null;
  const path = repo.git('config', 'core.hooksPath').stdout;
  if (path && path !== '.githooks') return `core.hooksPath=${path}`;
  const tool = repo.files.find((file) => /^(\.husky\/|\.?lefthook\.ya?ml$|\.pre-commit-config\.yaml$)/.test(file));
  if (tool) return tool;
  if (path) return null;
  const directory = resolve(repo.root, repo.git('rev-parse', '--git-common-dir').stdout, 'hooks');
  const active = existsSync(directory) ? readdirSync(directory).filter((name) => !name.endsWith('.sample')) : [];
  return active.length ? `hooks in .git/hooks (${active.join(', ')})` : null;
}

/** Why a branch cannot take a merge commit. ownRulesetId leaves out the ruleset being replaced. */
export function mergeCommitBlockers(nwo, branch, ownRulesetId) {
  const out = [];
  const rules = ghGet(`repos/${nwo}/rules/branches/${branch}`);
  for (const rule of rules.ok ? rules.data : []) {
    if (ownRulesetId !== undefined && rule.ruleset_id === ownRulesetId) continue;
    const source = `ruleset ${rule.ruleset_id}`;
    const methods = rule.parameters?.allowed_merge_methods;
    if (rule.type === 'required_linear_history') out.push(`${source} requires linear history`);
    if (rule.type === 'merge_queue' && rule.parameters?.merge_method !== 'MERGE') out.push(`${source} has a merge queue that does not merge`);
    if (rule.type === 'pull_request' && methods && !methods.includes('merge')) out.push(`${source} does not allow merge commits`);
  }
  if (ghGet(`repos/${nwo}/branches/${branch}/protection`).data?.required_linear_history?.enabled) out.push('classic branch protection requires linear history');
  return out;
}
