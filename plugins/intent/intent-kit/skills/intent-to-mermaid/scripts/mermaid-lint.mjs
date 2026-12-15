#!/usr/bin/env node
// Offline structural lint for Mermaid diagrams. No dependencies, no network, read-only.
// Usage: node mermaid-lint.mjs <file|-> [--json] [--strict]   |   node mermaid-lint.mjs --self-test
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const MAX_BYTES = 1024 * 1024;
const MAX_REPORTED = 200;
const HELP = `Usage:
  mermaid-lint.mjs <file|-> [--json] [--strict]
  mermaid-lint.mjs --self-test | --help

Checks the structure of Mermaid diagrams and the documented syntax traps, offline. Reads only the file you
name (or stdin with "-"), writes nothing, makes no network call. It does not replace a renderer.
A .mmd file is one diagram; a Markdown file has each \`\`\`mermaid fence checked.

Options:
  --json       Machine-readable output: { file, errors, warnings, issues: [{ severity, line, message }] }.
  --strict     Warnings also make the exit code 1.
  --self-test  Run the built-in cases and exit.

Output: findings on stdout as file:line: severity: message (or JSON); usage errors on stderr.
At most ${MAX_REPORTED} findings are printed.
Exit codes: 0 no errors, 1 errors found (or warnings with --strict), 2 usage error or unreadable file.

Examples:
  node scripts/mermaid-lint.mjs diagram.mmd
  node scripts/mermaid-lint.mjs notes.md --json
`;
const TYPES = [
  'flowchart', 'graph', 'sequenceDiagram', 'classDiagram', 'stateDiagram-v2', 'stateDiagram', 'erDiagram',
  'journey', 'gantt', 'pie', 'quadrantChart', 'requirementDiagram', 'gitGraph', 'mindmap', 'timeline',
  'C4Context', 'C4Container', 'C4Component', 'C4Dynamic', 'C4Deployment', 'sankey-beta', 'sankey',
  'xychart-beta', 'xychart', 'block-beta', 'block', 'packet-beta', 'packet', 'architecture-beta',
  'architecture', 'kanban', 'radar-beta', 'treemap-beta', 'zenuml',
];
const DIRECTIONS = new Set(['TB', 'TD', 'BT', 'RL', 'LR']);
const SEQUENCE_BLOCKS = /^(alt|opt|loop|par|critical|break|rect|box)\b/;
const SENSITIVE = [
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, 'an e-mail address'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}/, 'a GitHub token'],
  [/\bsk-[A-Za-z0-9_-]{20,}/, 'an API key'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'a cloud access key id'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
];

/** Pulls diagrams out of text: fenced ```mermaid blocks, or the whole text when it has no fences. */
export function extractDiagrams(text, fileHint = '') {
  const lines = text.split(/\r?\n/);
  const found = [];
  let current = null; // an open mermaid fence
  let other = null; // an open fence of another language: its content is not a diagram
  const closes = (fence, line) => new RegExp(`^\\s*${fence[0]}{${fence.length},}\\s*$`).test(line);
  for (let i = 0; i < lines.length; i += 1) {
    if (current) {
      if (closes(current.fence, lines[i])) { found.push(current); current = null; } else current.lines.push(lines[i]);
      continue;
    }
    if (other) { if (closes(other, lines[i])) other = null; continue; }
    const open = /^\s*(`{3,}|~{3,})\s*([\w-]*)/.exec(lines[i]);
    if (!open) continue;
    if (open[2].toLowerCase() === 'mermaid') current = { fence: open[1], start: i + 2, lines: [] };
    else other = open[1];
  }
  if (current) found.push(current);
  if (!found.length && !/\.(md|mdx|markdown)$/i.test(fileHint) && !/^\s*(`{3,}|~{3,})/m.test(text)) {
    found.push({ fence: '', start: 1, lines });
  }
  return found;
}

/** Removes front matter, directives and comments; returns [{ no, text }] with 1-based line offsets. */
function significant(diagramLines) {
  const out = [];
  let i = 0;
  if (diagramLines[0]?.trim() === '---') {
    i = 1;
    while (i < diagramLines.length && diagramLines[i].trim() !== '---') i += 1;
    i += 1;
  }
  for (; i < diagramLines.length; i += 1) {
    const text = diagramLines[i];
    const trimmed = text.trim();
    if (!trimmed || trimmed.startsWith('%%')) continue;
    out.push({ no: i + 1, text });
  }
  return out;
}

const stripQuoted = (text) => text.replace(/"[^"]*"/g, '""');

function lintFlowchart(rows, add) {
  const ids = new Set();
  let subgraphs = 0;
  let ends = 0;
  rows.forEach(({ no, text }, index) => {
    const line = text.trim();
    if (index === 0) {
      const dir = /^(?:flowchart|graph)\s+(\S+)/.exec(line);
      if (dir && !DIRECTIONS.has(dir[1].replace(/;$/, ''))) add('error', no, `unknown direction "${dir[1]}"; use TB, TD, BT, RL or LR`);
      return;
    }
    if (/^subgraph\b/.test(line)) subgraphs += 1;
    else if (/^end\s*;?$/.test(line)) ends += 1;
    if (/^(subgraph|end|direction|classDef|class|style|linkStyle|click|accTitle|accDescr)\b/.test(line)) return;
    if ((line.match(/"/g) || []).length % 2) add('error', no, 'unterminated double quote');
    const bare = stripQuoted(line);
    const open = (bare.match(/[[({]/g) || []).length;
    const close = (bare.match(/[\])}]/g) || []).length;
    if (open !== close) add('error', no, `unbalanced brackets (${open} opening, ${close} closing)`);
    if (/(?:-->|---|==>|-\.->|--[ox]|~~~)\s*(?:\|[^|]*\|\s*)?end\b/.test(bare) || /^end\s*(?:-->|---|==>|-\.->)/.test(bare)) add('error', no, 'lowercase "end" as a node id closes a subgraph; use "End" or another id');
    if (/\[\s*end\s*\]/.test(bare)) add('error', no, 'lowercase "end" as a label ends a subgraph; quote it or capitalise it');
    if (/(?:---|===)[ox][A-Za-z0-9_]/.test(bare)) add('warning', no, 'an id starting with "o" or "x" right after an arrow becomes a circle or cross edge; add a space or capitalise it');
    for (const label of bare.matchAll(/\[(?![\[(/\\<>"])([^\]]*)\]/g)) {
      if (/[()]/.test(label[1])) add('warning', no, `label "${label[1]}" has parentheses; wrap the label in double quotes`);
    }
    for (const match of line.matchAll(/(?:^|[&;]|-->|---|==>|-\.->|--[ox]|\|)\s*([A-Za-z_][A-Za-z0-9_]*)(?=\s*[[({]|\s*(?:-->|---|==>|-\.->|&|$|;))/g)) ids.add(match[1]);
  });
  if (subgraphs !== ends) add('error', rows.at(-1)?.no ?? 1, `${subgraphs} subgraph block(s) but ${ends} "end" line(s)`);
  if (ids.size > 25) add('warning', rows[0]?.no ?? 1, `${ids.size} nodes is hard to read; split the diagram by question or group with subgraph`);
}

function lintSequence(rows, add) {
  let depth = 0;
  for (const { no, text } of rows.slice(1)) {
    const line = text.trim();
    if (SEQUENCE_BLOCKS.test(line)) depth += 1;
    else if (/^end\s*$/.test(line)) { depth -= 1; if (depth < 0) { add('error', no, '"end" without an open block'); depth = 0; } }
  }
  if (depth > 0) add('error', rows.at(-1).no, `${depth} block(s) opened with alt, opt, loop, par, critical, break or rect are never closed with "end"`);
}

function lintBraces(rows, add, what) {
  // A block opens with "{" at the end of a line and closes with a lone "}". Braces inside
  // relationship symbols such as "||--o{" are not blocks.
  let depth = 0;
  for (const { no, text } of rows.slice(1)) {
    const bare = stripQuoted(text).trim();
    if (/\{$/.test(bare)) depth += 1;
    else if (/^\}$/.test(bare)) { depth -= 1; if (depth < 0) { add('error', no, `"}" without an open "{" in ${what}`); depth = 0; } }
  }
  if (depth > 0) add('error', rows.at(-1).no, `${depth} unclosed "{" in ${what}`);
}

/** Lints one diagram (array of lines). Returns [{ severity, line, message }] with lines relative to the diagram. */
export function lintDiagram(diagramLines) {
  const issues = [];
  const add = (severity, line, message) => issues.push({ severity, line, message });
  const rows = significant(diagramLines);
  if (!rows.length) { add('error', 1, 'the diagram is empty'); return issues; }
  const first = rows[0].text.trim().replace(/^(\S+).*$/, '$1').replace(/;$/, '');
  const type = TYPES.find((t) => t === first);
  if (!type) {
    add('error', rows[0].no, `first statement "${first}" is not a Mermaid diagram type (for example flowchart, sequenceDiagram, classDiagram, stateDiagram-v2, erDiagram)`);
    return issues;
  }
  if (type === 'flowchart' || type === 'graph') lintFlowchart(rows, add);
  else if (type === 'sequenceDiagram') lintSequence(rows, add);
  else if (type === 'classDiagram' || type === 'erDiagram') lintBraces(rows, add, type);
  else if (type.startsWith('stateDiagram')) lintBraces(rows, add, type);
  for (const { no, text } of rows) {
    if (/<\s*(script|iframe|object|embed)\b|javascript:|\bon[a-z]+\s*=/i.test(text)) add('error', no, 'script, frame or event-handler text is not allowed in a diagram');
    if (/^\s*click\b/.test(text)) add('warning', no, '"click" adds callbacks or links; renderers restrict it and it is rarely needed');
    for (const [pattern, label] of SENSITIVE) if (pattern.test(text)) add('warning', no, `looks like ${label}; remove or replace it with a placeholder`);
  }
  return issues;
}

/** Lints text that holds one or more diagrams. Returns [{ severity, line, message }] with file line numbers. */
export function lintText(text, fileHint = '') {
  const diagrams = extractDiagrams(text, fileHint);
  if (!diagrams.length) return [];
  const all = [];
  for (const diagram of diagrams) {
    for (const issue of lintDiagram(diagram.lines)) all.push({ ...issue, line: diagram.start + issue.line - 1 });
  }
  return all;
}

const GOOD = 'flowchart TD\n  a(["Start"]) --> b{"Ok?"}\n  b -->|"yes"| c(["Done"])\n  b -->|"no"| a\n';
const CASES = [
  ['clean flowchart', GOOD, 0, 0],
  ['no type', 'a --> b\n', 1, 0],
  ['bad direction', 'flowchart UP\n  a --> b\n', 1, 0],
  ['unterminated quote', 'flowchart TD\n  a["x] --> b\n', 1, 0],
  ['unbalanced bracket', 'flowchart TD\n  a[x --> b\n', 1, 0],
  ['er relationship braces', 'erDiagram\n  A ||--o{ B : has\n  B {\n    string id\n  }\n', 0, 0],
  ['lowercase end', 'flowchart TD\n  a --> end\n', 1, 0],
  ['unclosed subgraph', 'flowchart TD\n  subgraph s\n  a --> b\n', 1, 0],
  ['unclosed alt', 'sequenceDiagram\n  A->>B: hi\n  alt x\n  B-->>A: no\n', 1, 0],
  ['unclosed class', 'classDiagram\n  class A {\n  +int x\n', 1, 0],
  ['script in label', 'flowchart TD\n  a["<script>x</script>"] --> b\n', 1, 0],
  ['e-mail in label', 'flowchart TD\n  a["mail me@example.com"] --> b\n', 0, 1],
  ['parentheses in label', 'flowchart TD\n  a[Pay (card)] --> b\n', 0, 1],
  ['nested fence is not a diagram', 'text\n````markdown\n```mermaid\n<diagram>\n```\n````\n', 0, 0],
  ['markdown fence', 'text\n```mermaid\nflowchart TD\n  a --> b\n```\n', 0, 0],
];

function selfTest() {
  let failed = 0;
  for (const [name, text, errors, warnings] of CASES) {
    const issues = lintText(text, /fence/.test(name) ? 'x.md' : '');
    const e = issues.filter((i) => i.severity === 'error').length;
    const w = issues.filter((i) => i.severity === 'warning').length;
    const ok = e === errors && w === warnings;
    if (!ok) failed += 1;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} (errors ${e}/${errors}, warnings ${w}/${warnings})`);
  }
  console.log(failed ? `${failed} self-test case(s) failed` : `all ${CASES.length} self-test cases passed`);
  return failed ? 1 : 0;
}

function main(argv) {
  const args = argv.filter((a) => a === '-' || !a.startsWith('--'));
  const flags = new Set(argv.filter((a) => a !== '-' && a.startsWith('--')));
  if (flags.has('--help') || argv.includes('-h')) { process.stdout.write(HELP); return 0; }
  const known = new Set(['--json', '--strict', '--self-test']);
  const unknown = [...flags].filter((f) => !known.has(f));
  if (unknown.length) { console.error(`Error: unknown option ${unknown.join(', ')}. Options: --json, --strict, --self-test, --help.`); return 2; }
  if (flags.has('--self-test')) return selfTest();
  if (args.length !== 1) {
    console.error('Error: give exactly one file (or - for stdin). Run with --help for usage.');
    return 2;
  }
  const target = args[0];
  let text;
  try {
    if (target === '-') text = readFileSync(0, 'utf8');
    else {
      if (statSync(target).size > MAX_BYTES) { console.error(`${target}: larger than ${MAX_BYTES} bytes; refusing to read`); return 2; }
      text = readFileSync(target, 'utf8');
    }
  } catch (error) { console.error(`cannot read ${target}: ${error.code ?? error.message}`); return 2; }
  const issues = lintText(text, target);
  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.length - errors;
  if (flags.has('--json')) console.log(JSON.stringify({ file: target, errors, warnings, issues: issues.slice(0, MAX_REPORTED) }, null, 2));
  else {
    for (const i of issues.slice(0, MAX_REPORTED)) console.log(`${target}:${i.line}: ${i.severity}: ${i.message}`);
    if (issues.length > MAX_REPORTED) console.log(`... ${issues.length - MAX_REPORTED} more not shown`);
    console.log(issues.length ? `${errors} error(s), ${warnings} warning(s)` : 'no problems found');
  }
  return errors || (flags.has('--strict') && warnings) ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
