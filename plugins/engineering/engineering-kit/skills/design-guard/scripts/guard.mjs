#!/usr/bin/env node
// Installs the design contract and checker into a repository so that every agent gets them.
// Dry run unless --write. Changes only its own marked section of AGENTS.md and files under .design-kit/.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkFiles, sourceFiles } from './design-check.mjs';

const HELP = `Usage: node guard.mjs [--dir <repo>] [--write] [--ci] [--refresh-baseline]

  --write             apply (default: list what would happen)
  --ci                also add .github/workflows/design-check.yml
  --refresh-baseline  record today's findings again

Exit codes: 0 done, 2 usage or runtime error.`;

const argv = process.argv.slice(2);
if (argv.includes('--help')) { console.log(HELP); process.exit(0); }
const write = argv.includes('--write');
const at = argv.indexOf('--dir');
const root = resolve(at >= 0 ? argv[at + 1] : '.');
if (!existsSync(root)) { console.error(`guard: no such directory: ${root}`); process.exit(2); }

const here = dirname(fileURLToPath(import.meta.url));
const say = (verb, what) => console.log(`${write ? verb : `would: ${verb}`.padEnd(14)}  ${what}`);
const put = (path, content, verb) => {
  say(verb, path);
  if (!write) return;
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
};

const contract = readFileSync(join(here, '../assets/contract.md'), 'utf8').trim();
// The file agents already read wins: AGENTS.md, else an existing CLAUDE.md, else a new AGENTS.md.
const target = existsSync(join(root, 'AGENTS.md')) || !existsSync(join(root, 'CLAUDE.md')) ? 'AGENTS.md' : 'CLAUDE.md';
const current = existsSync(join(root, target)) ? readFileSync(join(root, target), 'utf8') : '';
const section = /<!-- design-kit:start -->[\s\S]*?<!-- design-kit:end -->/;
const next = section.test(current) ? current.replace(section, contract) : `${current.trimEnd()}${current.trim() ? '\n\n' : ''}${contract}\n`;
if (next === current) say('keep', `${target} (contract already current)`);
else put(target, next, current ? 'update' : 'create');

say(existsSync(join(root, '.design-kit/design-check.mjs')) ? 'update' : 'create', '.design-kit/design-check.mjs');
if (write) { mkdirSync(join(root, '.design-kit'), { recursive: true }); copyFileSync(join(here, 'design-check.mjs'), join(root, '.design-kit/design-check.mjs')); }
if (!existsSync(join(root, '.design-kit/config.json'))) put('.design-kit/config.json', `${JSON.stringify({ enabled: true, maxFileLines: 300, maxBlockLines: 80, maxLocalImports: 15, layers: {}, ignore: [] }, null, 2)}\n`, 'create');

if (!existsSync(join(root, '.design-kit/baseline.json')) || argv.includes('--refresh-baseline')) {
  const findings = checkFiles(root, sourceFiles(root));
  const counts = {};
  for (const f of findings) counts[`${f.rule} ${f.file}`] = (counts[`${f.rule} ${f.file}`] ?? 0) + 1;
  put('.design-kit/baseline.json', `${JSON.stringify(counts, Object.keys(counts).sort(), 2)}\n`, 'create');
  console.log(`      ${findings.length} existing finding(s) ${write ? 'recorded' : 'would be recorded'}; only new ones fail from now on.`);
}

const hook = ['.githooks/pre-commit', '.husky/pre-commit'].find((path) => existsSync(join(root, path)));
const line = 'node .design-kit/design-check.mjs';
if (hook && !readFileSync(join(root, hook), 'utf8').includes(line)) {
  say('add', `${hook}: ${line}`);
  // Right after the shebang: a hook that ends in "exit 0" would never reach an appended line.
  const body = readFileSync(join(root, hook), 'utf8');
  const after = body.startsWith('#!') ? body.indexOf('\n') + 1 || body.length : 0;
  if (write) writeFileSync(join(root, hook), `${body.slice(0, after)}${after && !body.slice(0, after).endsWith('\n') ? '\n' : ''}${line} || exit 1\n${body.slice(after)}`);
} else if (!hook) console.log('note  no .githooks or .husky pre-commit: add `node .design-kit/design-check.mjs` to your hook tool.');

if (argv.includes('--ci')) {
  const workflow = '.github/workflows/design-check.yml';
  if (existsSync(join(root, workflow))) say('keep', workflow);
  else put(workflow, `name: design-check
on:
  pull_request:
permissions:
  contents: read
jobs:
  design-check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7
        with:
          persist-credentials: false
      - run: node .design-kit/design-check.mjs
`, 'create');
}
if (!write) console.log('\nDry run. Add --write to apply.');
