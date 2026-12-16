#!/usr/bin/env node
// Claude Code hook. SessionStart: adds the design contract in code projects, so nobody has to ask
// for it. PostToolUse: checks the edited source file and reports new findings to the model.
// Read-only, no network, silent when there is nothing to say, never blocks.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MAX_BYTES = 1024 * 1024;
const MAX_LINES = 12;
const guard = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills/design-guard');
const PROJECT = /^(package\.json|pubspec\.yaml|Package\.swift|(settings|build)\.gradle(\.kts)?)$|\.(xcodeproj|xcworkspace)$/;

const read = (path) => { try { return readFileSync(path, 'utf8'); } catch { return ''; } };
const rootOf = (start) => {
  for (let dir = start; ; dir = dirname(dir)) {
    if (existsSync(join(dir, '.git')) || existsSync(join(dir, '.design-kit'))) return dir;
    if (dirname(dir) === dir) return start;
  }
};
const disabled = (root) => /"enabled"\s*:\s*false/.test(read(join(root, '.design-kit/config.json')));
const reply = (hookEventName, additionalContext) => process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName, additionalContext } }));

async function main() {
  const input = JSON.parse(readFileSync(0, 'utf8').slice(0, MAX_BYTES));
  const cwd = resolve(input.cwd ?? '.');
  const root = rootOf(cwd);
  if (disabled(root)) return;

  if (input.hook_event_name === 'SessionStart') {
    if (![root, cwd].some((dir) => readdirSync(dir).some((name) => PROJECT.test(name)))) return;
    // The repository already carries the contract: the host has loaded it.
    if (['AGENTS.md', 'CLAUDE.md'].some((name) => read(join(root, name)).includes('design-kit:start'))) return;
    reply('SessionStart', read(join(guard, 'assets/contract.md')));
    return;
  }

  const file = input.tool_input?.file_path;
  if (input.hook_event_name !== 'PostToolUse' || typeof file !== 'string') return;
  const path = resolve(cwd, file);
  const stat = statSync(path);
  if (!stat.isFile() || stat.size > MAX_BYTES) return;
  const base = rootOf(dirname(path));
  const local = relative(base, path);
  if (local.startsWith('..') || disabled(base)) return;
  const check = await import(pathToFileURL(join(guard, 'scripts/design-check.mjs')));
  const findings = check.beyondBaseline(check.checkFiles(base, [local]), check.readBaseline(base));
  if (!findings.length) return;
  const lines = findings.slice(0, MAX_LINES).map(check.describe);
  if (findings.length > MAX_LINES) lines.push(`... and ${findings.length - MAX_LINES} more`);
  reply('PostToolUse', `Design check on the file just written. Fix what your change introduced before reporting it done, or say why it stays. Mention older findings; do not refactor them unasked:\n${lines.join('\n')}`);
}

main().catch(() => {}).finally(() => process.exit(0));
