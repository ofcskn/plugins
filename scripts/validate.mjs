#!/usr/bin/env node
// Validates every plugin in this repository against the Agent Skills format and
// keeps the four host manifests and both marketplaces in step. No dependencies.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const errors = [];
const fail = (where, message) => errors.push(`${where}: ${message}`);
const readJson = (path) => {
  try { return JSON.parse(readFileSync(path, 'utf8')); }
  catch (error) { fail(relative(root, path), `invalid JSON (${error.message})`); return null; }
};

const PRINCIPLE = 'Intent prompting (often called intent engineering) means telling an AI not just what to produce, but why you want it and what decision, action, or outcome it needs to support. A prompt is only a projection of your goal: stating the real objective up front stops the model from guessing or giving generic filler.';
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** Minimal YAML front matter reader: top-level `key: value` pairs and one nested map. */
function frontMatter(text, where) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(text);
  if (!match) { fail(where, 'SKILL.md must start with YAML front matter between --- lines'); return null; }
  const data = {};
  let parent = null;
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim()) continue;
    const nested = /^\s{2,}([\w-]+):\s*(.*)$/.exec(line);
    const top = /^([\w-]+):\s*(.*)$/.exec(line);
    const value = (raw) => raw.replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
    if (top) { parent = top[1]; data[parent] = top[2] === '' ? {} : value(top[2]); }
    else if (nested && parent && typeof data[parent] === 'object') data[parent][nested[1]] = value(nested[2]);
    else fail(where, `unreadable front matter line: ${line}`);
  }
  return { data, body: text.slice(match[0].length) };
}

function checkSkill(dir, where) {
  const file = join(dir, 'SKILL.md');
  if (!existsSync(file)) return fail(where, 'missing SKILL.md');
  const parsed = frontMatter(readFileSync(file, 'utf8'), `${where}/SKILL.md`);
  if (!parsed) return;
  const { data, body } = parsed;
  const folder = dir.split('/').pop();
  if (typeof data.name !== 'string' || !NAME.test(data.name) || data.name.length > 64) fail(where, 'name must be 1-64 lowercase letters, digits and single hyphens');
  if (data.name !== folder) fail(where, `name "${data.name}" must equal the folder name "${folder}"`);
  if (typeof data.description !== 'string' || data.description.length < 1 || data.description.length > 1024) fail(where, 'description must be 1-1024 characters');
  if (data.license !== 'MIT') fail(where, 'license must be MIT');
  if (!body.includes(PRINCIPLE)) fail(where, 'SKILL.md must carry the intent principle sentence verbatim (see AGENTS.md)');
  if (typeof data.compatibility === 'string' && data.compatibility.length > 500) fail(where, 'compatibility must be at most 500 characters');
  if (/--/.test(String(data.name))) fail(where, 'name must not contain consecutive hyphens');
  if (body.trim().split(/\r?\n/).length > 500) fail(where, 'SKILL.md body should stay under 500 lines; move detail to references/');
}

function checkPlugin(pluginDir, marketplaces) {
  const where = relative(root, pluginDir);
  const manifests = {
    claude: join(pluginDir, '.claude-plugin/plugin.json'),
    codex: join(pluginDir, '.codex-plugin/plugin.json'),
    antigravity: join(pluginDir, '.antigravity-plugin/plugin.json'),
    chainabit: join(pluginDir, 'chainabit-plugin.json'),
  };
  const loaded = {};
  for (const [host, path] of Object.entries(manifests)) {
    if (!existsSync(path)) { fail(where, `missing ${relative(pluginDir, path)} (${host})`); continue; }
    loaded[host] = readJson(path);
  }
  const reference = loaded.claude;
  if (!reference) return;
  if (!NAME.test(reference.name)) fail(where, 'plugin name must be kebab-case');
  if (!SEMVER.test(reference.version)) fail(where, 'plugin version must be semver');
  if (where.split('/').pop() !== reference.name) fail(where, `folder must be named after the plugin (${reference.name})`);
  for (const [host, manifest] of Object.entries(loaded)) {
    if (!manifest) continue;
    if (manifest.name !== reference.name) fail(where, `${host} manifest name "${manifest.name}" differs from "${reference.name}"`);
    if (manifest.version !== reference.version) fail(where, `${host} manifest version ${manifest.version} differs from ${reference.version}`);
    if (manifest.description !== reference.description) fail(where, `${host} manifest description differs from the Claude manifest`);
  }
  if (loaded.codex && loaded.codex.skills !== './skills/') fail(where, 'codex manifest must declare "skills": "./skills/"');
  if (loaded.chainabit) {
    if (loaded.chainabit.schemaVersion !== 1) fail(where, 'chainabit schemaVersion must be 1');
    if (loaded.chainabit.id !== `plugin-${reference.name}`) fail(where, `chainabit id must be plugin-${reference.name}`);
  }

  const skillsDir = join(pluginDir, 'skills');
  const skills = existsSync(skillsDir) ? readdirSync(skillsDir).filter((name) => statSync(join(skillsDir, name)).isDirectory()).sort() : [];
  if (!skills.length) fail(where, 'plugin has no skills/<name>/SKILL.md');
  for (const skill of skills) checkSkill(join(skillsDir, skill), `${where}/skills/${skill}`);
  const declared = (loaded.chainabit?.components?.skills ?? []).slice().sort();
  const expected = skills.map((skill) => `skills/${skill}`);
  if (JSON.stringify(declared) !== JSON.stringify(expected)) fail(where, `chainabit components.skills must list exactly: ${expected.join(', ')}`);

  const group = where.split('/')[1];
  const claudeEntry = marketplaces.claude?.plugins?.find((entry) => entry.name === reference.name);
  if (!claudeEntry) fail(where, 'not listed in .claude-plugin/marketplace.json');
  else {
    if (claudeEntry.source !== `./${where}`) fail(where, `Claude marketplace source must be ./${where}`);
    if (claudeEntry.version !== reference.version) fail(where, 'Claude marketplace version differs from the plugin');
    if (claudeEntry.category !== group) fail(where, `Claude marketplace category must be the group "${group}"`);
  }
  const codexEntry = marketplaces.codex?.plugins?.find((entry) => entry.name === reference.name);
  if (!codexEntry) fail(where, 'not listed in .agents/plugins/marketplace.json');
  else if (codexEntry.source?.path !== `./${where}`) fail(where, `Codex marketplace path must be ./${where}`);
  return reference.name;
}

const marketplaces = {
  claude: readJson(join(root, '.claude-plugin/marketplace.json')),
  codex: readJson(join(root, '.agents/plugins/marketplace.json')),
};
const plugins = [];
const pluginsRoot = join(root, 'plugins');
for (const group of readdirSync(pluginsRoot).sort()) {
  const groupDir = join(pluginsRoot, group);
  if (!statSync(groupDir).isDirectory()) continue;
  if (!NAME.test(group)) fail(`plugins/${group}`, 'group folder must be kebab-case');
  for (const plugin of readdirSync(groupDir).sort()) {
    const dir = join(groupDir, plugin);
    if (statSync(dir).isDirectory()) plugins.push(checkPlugin(dir, marketplaces));
  }
}
for (const [host, marketplace] of Object.entries(marketplaces)) {
  for (const entry of marketplace?.plugins ?? []) {
    if (!plugins.includes(entry.name)) fail(`${host} marketplace`, `lists "${entry.name}", which has no plugin folder`);
  }
}

if (errors.length) {
  console.error(`✗ ${errors.length} problem(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`✔ ${plugins.length} plugin(s) valid: ${plugins.join(', ')}`);
