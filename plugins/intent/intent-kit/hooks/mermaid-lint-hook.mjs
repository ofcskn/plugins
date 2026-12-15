#!/usr/bin/env node
// Claude Code PostToolUse hook. After Write, Edit or MultiEdit, it lints Mermaid diagrams in the written file
// (.mmd, .mermaid, or Markdown with mermaid fences) and checks diagrams marked "%% intent-loop" as loops.
// Read-only: it reads the one file the tool wrote, writes nothing, runs no commands and makes no network call.
// Silent (no output, exit 0) when there is nothing to report. It never blocks the tool call.
import { readFileSync, statSync } from 'node:fs';
import { extname, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MAX_BYTES = 1024 * 1024;
const MAX_LINES = 10;
const DIAGRAM_FILES = new Set(['.mmd', '.mermaid']);
const MARKDOWN_FILES = new Set(['.md', '.mdx', '.markdown']);
const here = dirname(fileURLToPath(import.meta.url));
const skills = join(here, '..', 'skills');

function readInput() {
  try { return JSON.parse(readFileSync(0, 'utf8').slice(0, MAX_BYTES)); } catch { return null; }
}

async function main() {
  const input = readInput();
  const file = input?.tool_input?.file_path;
  if (!['Write', 'Edit', 'MultiEdit'].includes(input?.tool_name) || typeof file !== 'string') return;
  const ext = extname(file).toLowerCase();
  if (!DIAGRAM_FILES.has(ext) && !MARKDOWN_FILES.has(ext)) return;
  const stat = statSync(file);
  if (!stat.isFile() || stat.size > MAX_BYTES) return;
  const text = readFileSync(file, 'utf8');
  if (MARKDOWN_FILES.has(ext) && !/^\s*(`{3,}|~{3,})\s*mermaid/im.test(text)) return;

  const { lintText } = await import(pathToFileURL(join(skills, 'intent-to-mermaid/scripts/mermaid-lint.mjs')));
  const { checkText } = await import(pathToFileURL(join(skills, 'intent-to-loop/scripts/loop-check.mjs')));
  const findings = [
    ...lintText(text, file).map((i) => ({ ...i, source: 'mermaid-lint' })),
    ...checkText(text, { fileHint: file, markedOnly: true }).map((i) => ({ ...i, source: 'loop-check' })),
  ];
  if (!findings.length) return;
  const errors = findings.filter((i) => i.severity === 'error').length;
  const lines = findings.slice(0, MAX_LINES).map((i) => `- ${file}:${i.line} ${i.severity} (${i.source}): ${i.message}`);
  if (findings.length > MAX_LINES) lines.push(`- ... and ${findings.length - MAX_LINES} more`);
  const context = `Mermaid check found ${errors} error(s) and ${findings.length - errors} warning(s) in the file just written. Fix the errors, and fix or explain the warnings, before reporting the diagram as done:\n${lines.join('\n')}`;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: context } }));
}

main().catch(() => {}).finally(() => process.exit(0));
