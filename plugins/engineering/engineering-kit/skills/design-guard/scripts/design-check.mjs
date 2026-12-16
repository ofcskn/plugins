#!/usr/bin/env node
// Architecture and platform checks for TypeScript/JavaScript, Dart, Kotlin and Swift sources.
// Node.js 18+, no dependencies, no network. Writes only the baseline file, and only when asked.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const SOURCE = /\.(tsx?|jsx?|mjs|cjs|dart|kt|swift)$/;
const SKIP_DIR = /^(\.git|node_modules|Pods|build|dist|out|coverage|vendor|DerivedData|\.gradle|\.dart_tool|\.expo|\.next|\.design-kit)$/;
const SKIP_FILE = /(\.d\.ts|\.g\.dart|\.freezed\.dart|\.gen\.\w+|\.min\.js)$|(^|\/)(__tests__|test|tests|androidTest|Tests|UITests|mocks?|__mocks__)\/|\.(test|spec)\.\w+$|(Test|Tests)\.(kt|swift)$|_test\.dart$/;

const DATA = /(^|\/)(data|api|apis|network|repositories|repository|services|datasources?|db|database|storage|persistence|infrastructure)(\/|$)/i;
const DOMAIN = /(^|\/)(domain|entities|usecases?|use_cases|use-cases)(\/|$)/i;
const STATE = /(^|\/)(hooks|viewmodels?|view_models|state|stores?)\//i;
const STATE_FILE = /(ViewModel\.(kt|swift)|_view_?model\.dart|(^|\/)use[A-Z]\w*\.tsx?|\.(viewmodel|store)\.[jt]s)$/;
const DATA_FILE = /(Repository|DataSource|ApiClient|APIClient|Api|Dao)\.(kt|swift|tsx?)$|_(repository|data_source|api|dao)\.dart$|\.(repository|api|dao)\.ts$/;
const UI_DIR = /(^|\/)(ui|screens?|components?|views?|widgets|pages|presentation)\//i;
const THEME = /(^|\/)(theme|themes|tokens|styles?|design[-_]?system|colors?)(\/|\.|$)|(Theme|Colors?|Tokens)\.(kt|swift|tsx?)$|(_theme|_colors)\.dart$/i;

export function layerOf(path, text, layers = {}) {
  for (const [layer, pattern] of Object.entries(layers)) if (new RegExp(pattern).test(path)) return layer;
  if (STATE_FILE.test(path) || STATE.test(path)) return 'state';
  if (DOMAIN.test(path)) return 'domain';
  if (DATA.test(path) || DATA_FILE.test(path)) return 'data';
  if (UI_DIR.test(path) || /\.[jt]sx$/.test(path)) return 'ui';
  // Expo and Next routes live in app/; on Android "app/" is the module name, so only for JS.
  // Server files that share the folder name (Angular, Nest, API routes) are not views.
  if (/(^|\/)app\//.test(path) && /\.[jt]s$/.test(path) && !/(\.(service|controller|module|guard|interceptor|resolver)|\+api|(^|\/)route)\.[jt]s$/.test(path)) return 'ui';
  if (/\.swift$/.test(path) && /:\s*(some\s+)?View\b[^{]*\{/.test(text)) return 'ui';
  if (/\.kt$/.test(path) && /@Composable/.test(text)) return 'ui';
  if (/\.dart$/.test(path) && /extends\s+(Stateless|Stateful|Consumer|Hook)\w*Widget\b|extends\s+State</.test(text)) return 'ui';
  return 'other';
}

/** Blanks comments (and, when asked, string contents) while keeping every line and column. */
export function mask(text, blankStrings) {
  const out = text.split('');
  const blank = (from, to) => { for (let i = from; i < to; i += 1) if (out[i] !== '\n') out[i] = ' '; };
  for (let i = 0; i < text.length; i += 1) {
    const two = text.slice(i, i + 2);
    if (two === '//') { let end = text.indexOf('\n', i); if (end < 0) end = text.length; blank(i, end); i = end; }
    else if (two === '/*') { let end = text.indexOf('*/', i + 2); end = end < 0 ? text.length : end + 2; blank(i, end); i = end - 1; }
    else if (text[i] === '"' || text[i] === "'" || text[i] === '`') {
      const quote = text[i];
      let end = i + 1;
      while (end < text.length && text[end] !== quote && (quote === '`' || text[end] !== '\n')) end += text[end] === '\\' ? 2 : 1;
      // An unclosed quote on a line is prose, such as an apostrophe in JSX text.
      if (text[end] !== quote) continue;
      if (blankStrings) blank(i + 1, end);
      i = end;
    }
  }
  return out.join('');
}

const lineAt = (text, index) => text.slice(0, index).split('\n').length;

function closing(code, open) {
  const pair = { '(': ')', '{': '}' }[code[open]];
  let depth = 0;
  for (let i = open; i < code.length; i += 1) {
    if (code[i] === code[open]) depth += 1;
    else if (code[i] === pair) { depth -= 1; if (!depth) return i; }
  }
  return -1;
}

const BLOCKS = {
  js: /(?:^|\n)[ \t]*(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s+(\w+)|(?:^|\n)[ \t]*(?:export\s+)?const\s+([A-Za-z_]\w*)\s*(?::[^=\n]+)?=\s*(?:(?:React\.)?(?:memo|forwardRef)\(\s*)?(?:async\s*)?(?=\()/g,
  dart: /\bWidget\s+(\w+)\s*(?=\()/g,
  kt: /\bfun\s+(?:<[^>]+>\s*)?(?:[\w.<>]+\.)?(\w+)\s*(?=\()/g,
  swift: /\bfunc\s+(\w+)[^({\n]*(?=\()|\bvar\s+(body)\s*:\s*some\s+View\s*/g,
};

/** Functions, components and view bodies with their length in lines. */
function blocks(path, code) {
  const language = /\.dart$/.test(path) ? 'dart' : /\.kt$/.test(path) ? 'kt' : /\.swift$/.test(path) ? 'swift' : 'js';
  const out = [];
  for (const found of code.matchAll(BLOCKS[language])) {
    let at = found.index + found[0].length;
    if (code[at] === '(') { at = closing(code, at) + 1; if (at <= 0) continue; }
    const body = /[{(;]/.exec(code.slice(at));
    if (!body || body[0] === ';') continue;
    const open = at + body.index;
    const end = closing(code, open);
    if (end < 0) continue;
    const start = found.index + found[0].search(/\S/);
    out.push({ name: found[1] ?? found[2], line: lineAt(code, start), lines: lineAt(code, end) - lineAt(code, start) + 1 });
  }
  return out;
}

function imports(path, code) {
  const out = [];
  const pattern = /\.(dart)$/.test(path) ? /^\s*import\s+['"]([^'"]+)['"]/gm
    : /\.(kt|swift)$/.test(path) ? /^\s*import\s+([\w.]+)/gm
      : /(?:\bfrom\s+|\brequire\(\s*|\bimport\s+)['"]([^'"]+)['"]/g;
  for (const found of code.matchAll(pattern)) out.push({ spec: found[1], line: lineAt(code, found.index + found[0].search(/\S/)) });
  return out;
}

const IO = /\b(fetch\s*\(|axios\b|supabase\s*\.|firestore\s*\(|getFirestore\b|AsyncStorage\b|SecureStore\b|SQLite\b|http\.(get|post|put|delete)\s*\(|Dio\s*\(|SharedPreferences\b|URLSession\b|UserDefaults\b|FetchDescriptor\b|Retrofit\b|HttpClient\s*\()/g;
const UI_FRAMEWORK = /^(react|react-native|expo|@react-navigation|@expo)([-/]|$)|^package:flutter\/(material|cupertino|widgets)|^androidx\.(compose|activity|fragment|appcompat)|^android\.(app|view|widget)\b|^(SwiftUI|UIKit)$/;
const COLOR = {
  js: /['"`]#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})['"`]|['"`]rgba?\(/g,
  dart: /\bColor\(0x[0-9a-fA-F]+\)|\bColor\.fromARGB\(|\bColors\.(?!transparent)\w+/g,
  kt: /\bColor\(0x[0-9a-fA-F]+\)|\bColor\.(Red|Green|Blue|Black|White|Gray|Yellow|Cyan|Magenta|DarkGray|LightGray)\b/g,
  swift: /\bColor\(\s*(red|hex|\.sRGB)\b|\bUIColor\(\s*red:|#colorLiteral/g,
};
const SCALING_OFF = /allowFontScaling\s*=\s*\{\s*false|maxFontSizeMultiplier\s*=\s*\{\s*1(\.0)?\s*\}|TextScaler\.noScaling|textScaleFactor\s*:\s*1(\.0)?\b|\.font\(\s*\.system\(\s*size\s*:|\bfontScale\s*=\s*1(\.0)?f?\b/g;

export function checkText(path, text, config = {}) {
  const findings = [];
  const add = (severity, rule, line, message, principle, fix) => findings.push({ severity, rule, file: path, line, message, principle, fix });
  const layer = layerOf(path, text, config.layers);
  const noComments = mask(text, false);
  const code = mask(text, true);
  const language = /\.dart$/.test(path) ? 'dart' : /\.kt$/.test(path) ? 'kt' : /\.swift$/.test(path) ? 'swift' : 'js';
  const each = (source, pattern, report) => { for (const found of source.matchAll(pattern)) report(found, lineAt(source, found.index)); };

  const size = text.split('\n').filter((line) => line.trim()).length;
  const maxFile = config.maxFileLines ?? 300;
  if (size > maxFile) add('warn', 'file-size', 1, `${size} lines (limit ${maxFile})`, 'High Cohesion', 'split by responsibility into separate files');

  const maxBlock = config.maxBlockLines ?? 80;
  for (const block of blocks(path, code)) {
    if (block.lines > maxBlock) add('warn', 'block-size', block.line, `${block.name} is ${block.lines} lines (limit ${maxBlock})`, 'High Cohesion', 'extract child components or move logic to a state holder or domain function');
  }

  const found = imports(path, noComments);
  const local = found.filter(({ spec }) => /^(\.|@\/|~\/)|^package:/.test(spec) && !/^package:flutter/.test(spec));
  const maxImports = config.maxLocalImports ?? 15;
  if (local.length > maxImports) add('warn', 'fan-out', 1, `${local.length} local imports (limit ${maxImports})`, 'Low Coupling', 'move orchestration behind a controller or facade');

  for (const { spec, line } of found) {
    const target = /\.kt$/.test(path) ? spec.replace(/\./g, '/') : spec;
    if (layer === 'domain' && UI_FRAMEWORK.test(spec)) add('error', 'domain-imports-framework', line, `domain code imports ${spec}`, 'Protected Variations', 'keep the domain free of UI and platform types');
    if (layer === 'domain' && DATA.test(target)) add('error', 'domain-imports-data', line, `domain code imports ${spec}`, 'Low Coupling', 'declare an interface in the domain and implement it in data');
    if (layer === 'data' && UI_DIR.test(target)) add('error', 'data-imports-ui', line, `data code imports ${spec}`, 'Low Coupling', 'data returns values or streams; the UI observes them');
    if (layer === 'ui' && DATA.test(target) && !/\/(model|models|dto)\//i.test(target)) add('warn', 'ui-imports-data', line, `view imports ${spec}`, 'Indirection', 'go through a view model, hook or use case');
  }

  // An async component only exists on a server (React Server Components), where fetching is idiomatic.
  const server = /export\s+default\s+async\s+function/.test(code);
  if ((layer === 'ui' && !server) || layer === 'domain') {
    each(code, IO, (match, line) => add('error', `${layer}-does-io`, line, `${layer === 'ui' ? 'view' : 'domain'} code performs I/O (${match[1].replace(/\s*\($/, '')})`, 'Information Expert', 'move I/O into a repository or service and inject it'));
  }
  if (layer === 'ui') {
    each(code, /(?<!class\s)(?<!struct\s)\b([A-Z]\w*(?:Repository|DataSource|ApiClient|APIClient|Dao))\s*\(/g, (match, line) => add('warn', 'ui-creates-data', line, `view constructs ${match[1]}`, 'Creator', 'create it at the composition root and inject it'));
    if (!THEME.test(path)) each(noComments, COLOR[language], (match, line) => add('warn', 'hardcoded-color', line, `hard-coded colour ${match[0].replace(/^['"`]|['"`]$/g, '').replace(/\($/, '()')}`, 'Platform: dark mode and contrast', 'use a semantic system or theme colour'));
    iconButtons(path, noComments, code, add);
  }
  each(noComments, SCALING_OFF, (match, line) => add('error', 'fixed-text-size', line, `text does not follow the user's size setting (${match[0].trim()})`, 'Platform: Dynamic Type and font scaling', 'use text styles that scale'));
  if (/\b(class|struct|object)\s+\w*(Manager|Helper|Utils?|Misc)\b/.test(code) && size > 150) add('warn', 'grab-bag', 1, 'large Manager/Helper/Utils type', 'High Cohesion', 'name each responsibility and give it its own type');
  return findings;
}

function iconButtons(path, noComments, code, add) {
  const report = (index) => add('warn', 'unlabelled-control', lineAt(code, index), 'icon-only control without an accessibility label', 'Platform: screen readers', 'give it a label that says what it does');
  if (/\.[jt]sx$/.test(path)) {
    for (const found of noComments.matchAll(/<(Pressable|TouchableOpacity|TouchableHighlight)\b[\s\S]*?<\/\1>/g)) {
      if (!/accessibilityLabel|aria-label|<\w*Text\b|\{\s*children\s*\}|title=/.test(found[0])) report(found.index);
    }
  } else if (/\.dart$/.test(path)) {
    for (const found of code.matchAll(/\bIconButton(\.\w+)?\s*(?=\()/g)) {
      const open = found.index + found[0].length;
      if (!/\b(tooltip|semanticLabel)\s*:/.test(code.slice(open, closing(code, open) + 1))) report(found.index);
    }
  } else if (/\.kt$/.test(path)) {
    for (const found of code.matchAll(/\bIconButton\s*(?=\()/g)) {
      const open = code.indexOf('{', closing(code, found.index + found[0].length));
      if (open > 0 && /contentDescription\s*=\s*null/.test(code.slice(open, closing(code, open) + 1))) report(found.index);
    }
  }
}

export function loadConfig(root) {
  try { return JSON.parse(readFileSync(join(root, '.design-kit/config.json'), 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return {}; throw new Error(`.design-kit/config.json: ${error.message}`); }
}

export function sourceFiles(root, dir = '', out = []) {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) { if (!SKIP_DIR.test(entry.name)) sourceFiles(root, path, out); }
    else if (SOURCE.test(entry.name)) out.push(path);
  }
  return out;
}

export const checked = (path, config = {}) => SOURCE.test(path) && !SKIP_FILE.test(path) && !(config.ignore ?? []).some((pattern) => new RegExp(pattern).test(path));

export function checkFiles(root, files, config = loadConfig(root)) {
  return files.filter((file) => checked(file, config)).flatMap((file) => {
    try { return checkText(file, readFileSync(join(root, file), 'utf8'), config); } catch { return []; }
  });
}

/** Findings beyond what the baseline records, counted per rule and file. */
export function beyondBaseline(findings, baseline) {
  const left = { ...baseline };
  return findings.filter((finding) => {
    const key = `${finding.rule} ${finding.file}`;
    if (left[key] > 0) { left[key] -= 1; return false; }
    return true;
  });
}

export function readBaseline(root) {
  try { return JSON.parse(readFileSync(join(root, '.design-kit/baseline.json'), 'utf8')); } catch { return {}; }
}

export const describe = (f) => `${f.severity.padEnd(5)} ${f.rule.padEnd(24)} ${f.file}:${f.line}  ${f.message} [${f.principle}] -> ${f.fix}`;

const HELP = `Usage: node design-check.mjs [file ...] [--dir <root>] [--json] [--strict] [--all] [--write-baseline]

Reports layer, responsibility, size and platform problems. Findings recorded in
.design-kit/baseline.json are hidden unless --all, so an existing project only fails on new ones.
Settings: .design-kit/config.json (maxFileLines, maxBlockLines, maxLocalImports, layers, ignore).

Exit codes: 0 no new error (no new finding with --strict), 1 otherwise, 2 usage or runtime error.`;

function main(argv) {
  if (argv.includes('--help')) { console.log(HELP); return 0; }
  const at = argv.indexOf('--dir');
  const root = resolve(at >= 0 ? argv[at + 1] : '.');
  const named = argv.filter((arg, index) => !arg.startsWith('--') && index !== at + (at >= 0 ? 1 : NaN));
  if (!existsSync(root)) throw new Error(`no such directory: ${root}`);
  const files = named.length ? named.map((file) => relative(root, resolve(root, file))) : sourceFiles(root);
  const all = checkFiles(root, files);
  if (argv.includes('--write-baseline')) {
    const counts = {};
    for (const finding of all) counts[`${finding.rule} ${finding.file}`] = (counts[`${finding.rule} ${finding.file}`] ?? 0) + 1;
    mkdirSync(dirname(join(root, '.design-kit/baseline.json')), { recursive: true });
    writeFileSync(join(root, '.design-kit/baseline.json'), `${JSON.stringify(counts, Object.keys(counts).sort(), 2)}\n`);
    console.log(`Baseline written: ${all.length} existing finding(s).`);
    return 0;
  }
  const findings = argv.includes('--all') ? all : beyondBaseline(all, readBaseline(root));
  const errors = findings.filter((f) => f.severity === 'error').length;
  if (argv.includes('--json')) console.log(JSON.stringify({ files: files.length, errors, warnings: findings.length - errors, findings }, null, 2));
  else {
    for (const finding of findings) console.log(describe(finding));
    console.log(`${files.length} file(s): ${errors} error(s), ${findings.length - errors} warning(s)${all.length > findings.length ? `, ${all.length - findings.length} in baseline` : ''}.`);
  }
  return (argv.includes('--strict') ? findings.length : errors) ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try { process.exit(main(process.argv.slice(2))); }
  catch (error) { console.error(`design-check: ${error.message}`); process.exit(2); }
}
