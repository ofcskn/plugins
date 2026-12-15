#!/usr/bin/env node
// Checks that a Mermaid flowchart is a well-formed loop: a cycle exists, every cycle can exit, every route
// around a cycle passes a limit decision, and success, stall and escalation paths exist. Offline, read-only.
// Usage: node loop-check.mjs <file|-> [--json] [--strict] [--all]   |   node loop-check.mjs --self-test
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PATTERNS, skeleton } from './loop-skeleton.mjs';

export const MAX_BYTES = 1024 * 1024;
const HELP = `Usage:
  loop-check.mjs <file|-> [--json] [--strict] [--all]
  loop-check.mjs --self-test | --help

Checks that a Mermaid flowchart is a well-formed loop, offline: there is a cycle, every cycle can exit,
every route around a cycle passes a limit decision, and success, stall and escalation paths exist.
Reads only the file you name (or stdin with "-"), writes nothing, makes no network call.
By default it checks diagrams marked "%% intent-loop"; if none is marked, every flowchart.

Options:
  --all        Check every flowchart, marked or not.
  --json       Machine-readable output: { file, errors, warnings, issues: [{ severity, line, message }] }.
  --strict     Warnings also make the exit code 1.
  --self-test  Run the built-in cases and exit.

Output: findings on stdout as file:line: severity: message (or JSON); usage errors on stderr.
Exit codes: 0 no errors, 1 errors found (or warnings with --strict), 2 usage error or unreadable file.

Examples:
  node scripts/loop-check.mjs my-loop.mmd
  node scripts/loop-check.mjs plan.md --all --json
`;
const MARKER = /^\s*%%\s*intent-loop\b/m;
const LIMIT = /\b(limit|max(?:imum)?|budget|time ?out|reached|spent|exhausted|retired)\b/i;
const SUCCESS = /\b(done|success|succeeded|met|passed?|pass(?:es)?|accepted?|complete[d]?|answered|achieved|target|retired)\b/i;
const STALL = /\b(stall(?:ed)?|no progress|better|improv\w*|closer|same failure|new evidence|learn\w*|repeat\w*|in a row)\b/i;
const ESCALATE = /\b(escalat\w*|owner|human|ask|hand[- ]?off|authori[sz]e\w*|alert|reviewer)\b/i;

/** Mermaid fences of a text; a whole text with no fences counts as one diagram unless it is Markdown. */
export function extractDiagrams(text, fileHint = '') {
  const lines = text.split(/\r?\n/);
  const found = [];
  let current = null;
  let other = null;
  const closes = (fence, line) => new RegExp(`^\\s*${fence[0]}{${fence.length},}\\s*$`).test(line);
  for (let i = 0; i < lines.length; i += 1) {
    if (current) { if (closes(current.fence, lines[i])) { found.push(current); current = null; } else current.lines.push(lines[i]); continue; }
    if (other) { if (closes(other, lines[i])) other = null; continue; }
    const open = /^\s*(`{3,}|~{3,})\s*([\w-]*)/.exec(lines[i]);
    if (!open) continue;
    if (open[2].toLowerCase() === 'mermaid') current = { fence: open[1], start: i + 2, lines: [] };
    else other = open[1];
  }
  if (current) found.push(current);
  if (!found.length && !/\.(md|mdx|markdown)$/i.test(fileHint) && !/^\s*(`{3,}|~{3,})/m.test(text)) found.push({ fence: '', start: 1, lines });
  return found;
}

const ARROW = /(?:<?-{2,}>?|<?={2,}>?|<?-\.+-?>?|--[ox]|~~~)/;
const SKIP = /^(subgraph|end|direction|classDef|class|style|linkStyle|click|accTitle|accDescr|flowchart|graph)\b/;

function shapeOf(rest) {
  if (rest.startsWith('{{')) return 'hexagon';
  if (rest.startsWith('{')) return 'decision';
  if (rest.startsWith('([')) return 'terminal';
  if (rest.startsWith('[(')) return 'store';
  if (rest.startsWith('((')) return 'circle';
  if (rest.startsWith('[')) return 'process';
  if (rest.startsWith('(')) return 'rounded';
  return 'bare';
}

/** Parses a flowchart into nodes and edges. Returns { nodes: Map, edges: [] }. */
export function parseFlowchart(diagramLines) {
  const nodes = new Map();
  const edges = [];
  const texts = [];
  const keep = (value) => { texts.push(value); return `\u0001${texts.length - 1}\u0001`; };
  const restore = (value) => value.replace(/\u0001(\d+)\u0001/g, (_, n) => texts[Number(n)]);
  const note = (id, rest, line) => {
    const clean = restore(rest).replace(/^[[({]+|[\])}]+$/g, '').replace(/^"|"$/g, '');
    const known = nodes.get(id);
    if (!known) nodes.set(id, { id, shape: shapeOf(rest), text: clean, line });
    else if (rest && known.shape === 'bare') Object.assign(known, { shape: shapeOf(rest), text: clean });
  };
  let started = false;
  diagramLines.forEach((raw, index) => {
    let line = raw.replace(/%%.*$/, '').trim();
    if (!line) return;
    if (!started) { started = /^(flowchart|graph)\b/.test(line); if (started || line === '---') return; return; }
    if (SKIP.test(line)) return;
    line = line.replace(/"[^"]*"/g, (m) => keep(m.slice(1, -1))).replace(/:::\w+/g, '').replace(/;\s*$/, '');
    line = line.replace(/--\s+([^-<>|=]+?)\s+-->/g, '-->|$1|').replace(/==\s+([^=<>|-]+?)\s+==>/g, '==>|$1|').replace(/-\.\s+([^-<>|.]+?)\s+\.->/g, '-.->|$1|');
    const parts = [];
    const operator = new RegExp(`\\s*${ARROW.source}\\s*(?:\\|([^|]*)\\|)?\\s*`, 'g');
    let last = 0;
    let match;
    while ((match = operator.exec(line))) {
      parts.push({ nodes: line.slice(last, match.index), label: null });
      parts.at(-1).next = restore((match[1] ?? '').trim());
      last = operator.lastIndex;
    }
    parts.push({ nodes: line.slice(last), label: null });
    const groups = parts.map((part) => part.nodes.split('&').map((token) => {
      const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*(.*?)\s*$/.exec(token);
      if (!m) return null;
      note(m[1], m[2], index + 1);
      return m[1];
    }).filter(Boolean));
    for (let i = 0; i < groups.length - 1; i += 1) {
      for (const from of groups[i]) for (const to of groups[i + 1]) edges.push({ from, to, label: parts[i].next || '', line: index + 1 });
    }
  });
  return { nodes, edges };
}

/** Tarjan strongly connected components over the ids in `ids`, using only edges between them. */
export function components(ids, edges) {
  const set = new Set(ids);
  const next = new Map(ids.map((id) => [id, []]));
  for (const { from, to } of edges) if (set.has(from) && set.has(to)) next.get(from).push(to);
  let counter = 0;
  const index = new Map();
  const low = new Map();
  const onStack = new Set();
  const stack = [];
  const out = [];
  const visit = (v) => {
    index.set(v, counter); low.set(v, counter); counter += 1; stack.push(v); onStack.add(v);
    for (const w of next.get(v)) {
      if (!index.has(w)) { visit(w); low.set(v, Math.min(low.get(v), low.get(w))); }
      else if (onStack.has(w)) low.set(v, Math.min(low.get(v), index.get(w)));
    }
    if (low.get(v) === index.get(v)) {
      const group = [];
      let w;
      do { w = stack.pop(); onStack.delete(w); group.push(w); } while (w !== v);
      out.push(group);
    }
  };
  for (const id of ids) if (!index.has(id)) visit(id);
  const selfLoops = new Set(edges.filter((e) => e.from === e.to).map((e) => e.from));
  return out.filter((group) => group.length > 1 || selfLoops.has(group[0]));
}

const label = (n) => `"${n.text || n.id}"`;

/** Checks one flowchart. Returns [{ severity, line, message }]. */
export function checkLoop(diagramLines, startLine = 1) {
  const issues = [];
  const add = (severity, line, message) => issues.push({ severity, line: startLine + line - 1, message });
  const first = diagramLines.map((l) => l.trim()).find((l) => l && !l.startsWith('%%') && l !== '---');
  if (!/^(flowchart|graph)\b/.test(first ?? '')) { add('error', 1, 'a loop is drawn as a flowchart; the first statement is not "flowchart" or "graph"'); return issues; }
  const { nodes, edges } = parseFlowchart(diagramLines);
  const ids = [...nodes.keys()];
  const cycles = components(ids, edges);
  if (!cycles.length) { add('error', 1, 'no cycle: nothing in this diagram goes back to an earlier step, so it is not a loop'); return issues; }

  const decisions = ids.map((id) => nodes.get(id)).filter((n) => n.shape === 'decision');
  const bounds = new Set(decisions.filter((n) => LIMIT.test(n.text)).map((n) => n.id));
  if (!bounds.size) add('error', 1, 'no limit decision: add a decision such as "Round N reached or budget spent?" that every continuing route passes through');
  else {
    const open = components(ids.filter((id) => !bounds.has(id)), edges);
    for (const group of open) {
      const names = group.map((id) => nodes.get(id).text || id).slice(0, 4).join(' → ');
      add('error', nodes.get(group[0]).line, `unbounded cycle: these steps can repeat without passing a limit decision (${names}${group.length > 4 ? ' …' : ''})`);
    }
  }

  const exits = [];
  for (const group of cycles) {
    const inside = new Set(group);
    const leaving = edges.filter((e) => inside.has(e.from) && !inside.has(e.to));
    if (!leaving.length) add('error', nodes.get(group[0]).line, `a cycle has no exit: nothing leaves ${group.slice(0, 3).map((id) => nodes.get(id).text || id).join(', ')}`);
    exits.push(...leaving);
  }
  const exitText = exits.map((e) => `${e.label} ${nodes.get(e.to)?.text ?? ''}`).join(' | ');
  const allText = ids.map((id) => nodes.get(id).text).join(' | ') + ' | ' + edges.map((e) => e.label).join(' | ');
  if (exits.length && !SUCCESS.test(exitText)) add('warning', 1, 'no success exit: no way out of the loop is labelled as done, met or passed');
  if (!STALL.test(allText)) add('warning', 1, 'no progress check: nothing asks whether a round got better, so the loop can repeat the same mistake');
  if (!ESCALATE.test(allText)) add('warning', 1, 'no escalation: no stop hands the situation to a human or owner');
  for (const node of decisions) {
    const out = edges.filter((e) => e.from === node.id);
    if (out.length > 1 && out.some((e) => !e.label)) add('warning', node.line, `decision ${label(node)} has an outgoing edge without a label`);
  }
  return issues;
}

/** Checks the loops of a text. By default only diagrams marked "%% intent-loop"; if none is marked, every flowchart. */
export function checkText(text, { fileHint = '', markedOnly = false, all = false } = {}) {
  const diagrams = extractDiagrams(text, fileHint);
  const marked = diagrams.filter((d) => MARKER.test(d.lines.join('\n')));
  const wanted = all || /\.loop\.mmd$/i.test(fileHint) ? diagrams : marked.length ? marked : markedOnly ? [] : diagrams;
  const issues = [];
  for (const diagram of wanted) issues.push(...checkLoop(diagram.lines, diagram.start));
  return issues;
}

const CASES = [
  ['refine skeleton', skeleton('refine', { intent: 'x' }), 0, 0],
  ['no cycle', 'flowchart TD\n  a["Start"] --> b{"Done?"}\n  b -->|"yes"| c(["Stop: done"])\n', 1, 0],
  ['no exit and no limit', 'flowchart TD\n  a["Work"] --> b["Check"]\n  b --> a\n', 2, 2],
  ['route that skips the limit', 'flowchart TD\n  s["Work"] --> d{"Met?"}\n  d -->|"yes"| e(["Stop: done"])\n  d -->|"no"| b{"Better than last round?"}\n  b -->|"no, 2 in a row"| h(["Stop: escalate to owner"])\n  b -->|"yes"| s\n  d -->|"stuck"| l{"Round 3 reached?"}\n  l -->|"yes"| o(["Stop: limit"])\n  l -->|"no"| s\n', 1, 0],
  ['no limit decision', 'flowchart TD\n  s["Work"] --> d{"Met?"}\n  d -->|"yes"| e(["Stop: done"])\n  d -->|"no"| s\n', 1, 2],
  ['unlabelled decision', 'flowchart TD\n  s["Work"] --> d{"Met?"}\n  d --> e(["Stop: done, ask owner if stalled, better?"])\n  d --> l{"Round 3 reached?"}\n  l -->|"no"| s\n  l -->|"yes"| e\n', 0, 1],
  ['not a flowchart', 'sequenceDiagram\n  A->>B: hi\n', 1, 0],
  ...Object.keys(PATTERNS).map((id) => [`${id} skeleton`, skeleton(id, { intent: 'example' }), 0, 0]),
];

function selfTest() {
  let failed = 0;
  for (const [name, text, errors, warnings] of CASES) {
    const issues = checkText(text, { all: true });
    const e = issues.filter((i) => i.severity === 'error').length;
    const w = issues.filter((i) => i.severity === 'warning').length;
    const ok = e === errors && w === warnings;
    if (!ok) { failed += 1; for (const i of issues) console.log(`     ${i.severity}: ${i.message}`); }
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} (errors ${e}/${errors}, warnings ${w}/${warnings})`);
  }
  console.log(failed ? `${failed} self-test case(s) failed` : `all ${CASES.length} self-test cases passed`);
  return failed ? 1 : 0;
}

function main(argv) {
  const args = argv.filter((a) => a === '-' || !a.startsWith('--'));
  const flags = new Set(argv.filter((a) => a !== '-' && a.startsWith('--')));
  if (flags.has('--help') || argv.includes('-h')) { process.stdout.write(HELP); return 0; }
  const known = new Set(['--json', '--strict', '--all', '--self-test']);
  const unknown = [...flags].filter((f) => !known.has(f));
  if (unknown.length) { console.error(`Error: unknown option ${unknown.join(', ')}. Options: --json, --strict, --all, --self-test, --help.`); return 2; }
  if (flags.has('--self-test')) return selfTest();
  if (args.length !== 1) { console.error('Error: give exactly one file (or - for stdin). Run with --help for usage.'); return 2; }
  const target = args[0];
  let text;
  try {
    if (target === '-') text = readFileSync(0, 'utf8');
    else {
      if (statSync(target).size > MAX_BYTES) { console.error(`${target}: larger than ${MAX_BYTES} bytes; refusing to read`); return 2; }
      text = readFileSync(target, 'utf8');
    }
  } catch (error) { console.error(`cannot read ${target}: ${error.code ?? error.message}`); return 2; }
  const issues = checkText(text, { fileHint: target, all: flags.has('--all') });
  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.length - errors;
  if (flags.has('--json')) console.log(JSON.stringify({ file: target, errors, warnings, issues }, null, 2));
  else {
    for (const i of issues.slice(0, 200)) console.log(`${target}:${i.line}: ${i.severity}: ${i.message}`);
    if (issues.length > 200) console.log(`... ${issues.length - 200} more not shown`);
    console.log(issues.length ? `${errors} error(s), ${warnings} warning(s)` : 'loop looks sound: it has a cycle, an exit, a limit on every route, and stall and escalation paths');
  }
  return errors || (flags.has('--strict') && warnings) ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
