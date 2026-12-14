#!/usr/bin/env node
// Copies the skills of one plugin into a skills folder that an agent reads.
// For hosts that load Agent Skills folders directly (Codex, Antigravity, Chainabit,
// Claude Code without the plugin system, any other Agent Skills host).
//
//   node scripts/install-skills.mjs --plugin intent/intent-kit --target agents
//   node scripts/install-skills.mjs --plugin intent/intent-kit --target ./my-repo/.agents/skills
//   node scripts/install-skills.mjs --plugin intent/intent-kit --target chainabit --dry-run
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const option = (name) => { const index = args.indexOf(`--${name}`); return index === -1 ? undefined : args[index + 1]; };
const flag = (name) => args.includes(`--${name}`);

const presets = {
  agents: join(homedir(), '.agents/skills'),        // Codex and Antigravity (agy), user scope
  claude: join(homedir(), '.claude/skills'),        // Claude Code, user scope
  chainabit: join(homedir(), '.chainabit/skills'),  // Chainabit, user scope
  gemini: join(homedir(), '.gemini/skills'),        // Antigravity and Gemini CLI, user scope
};

const plugin = option('plugin');
const targetArg = option('target');
if (!plugin || !targetArg || flag('help')) {
  console.log(`Usage: node scripts/install-skills.mjs --plugin <group>/<plugin> --target <${Object.keys(presets).join('|')}|path> [--only a,b] [--force] [--dry-run]`);
  process.exit(plugin && targetArg ? 0 : 1);
}
const source = join(root, 'plugins', plugin, 'skills');
if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(plugin) || !existsSync(source)) {
  console.error(`No plugin at plugins/${plugin}/skills`);
  process.exit(1);
}
const target = presets[targetArg] ?? resolve(targetArg);
const only = option('only')?.split(',').map((name) => name.trim()).filter(Boolean);
const skills = readdirSync(source).filter((name) => !only || only.includes(name)).sort();
if (only) for (const name of only) if (!skills.includes(name)) { console.error(`Unknown skill: ${name}`); process.exit(1); }

const dryRun = flag('dry-run');
if (!dryRun) mkdirSync(target, { recursive: true });
let skipped = 0;
for (const skill of skills) {
  const destination = join(target, skill);
  if (existsSync(destination) && !flag('force')) { console.log(`skip    ${destination} (exists; --force replaces it)`); skipped += 1; continue; }
  console.log(`${dryRun ? 'would copy' : 'copy'}  ${skill} -> ${destination}`);
  if (dryRun) continue;
  rmSync(destination, { recursive: true, force: true });
  cpSync(join(source, skill), destination, { recursive: true });
}
console.log(`${dryRun ? 'Dry run: ' : ''}${skills.length - skipped} skill(s) ${dryRun ? 'would be ' : ''}installed in ${target}${skipped ? `, ${skipped} skipped` : ''}.`);
