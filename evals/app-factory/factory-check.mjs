#!/usr/bin/env node
// Code gates of the app-factory eval. Read-only. Node.js 18+, no dependencies.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, basename } from 'node:path';

const HELP = `Usage: node factory-check.mjs --app <dir> [--registry apps.json --self <id>]
                        [--compare <sibling app dir>]... [--json]

apps.json: { "shared": ["example-publisher.com"], "apps": [ { "id": "habit", "names": [], "bundleIds": [],
"domains": [], "serviceIds": [] } ] }. --self is the entry of the app being checked.
Exit codes: 0 all code gates pass, 1 a gate fails, 2 usage error or not a mobile app.`;
const argv = process.argv.slice(2);
if (argv.includes('--help')) { console.log(HELP); process.exit(0); }
const option = (name) => { const at = argv.indexOf(`--${name}`); return at >= 0 ? argv[at + 1] : undefined; };
const root = resolve(option('app') ?? '.');

const SKIP = /(^|\/)(\.git|node_modules|Pods|build|dist|\.expo|\.dart_tool|\.gradle|DerivedData|\.design-kit)(\/|$)|(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|pubspec\.lock|Podfile\.lock)$/;
function walk(dir = '', out = []) {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = dir ? `${dir}/${entry.name}` : entry.name;
    if (SKIP.test(path)) continue;
    if (entry.isDirectory()) walk(path, out); else out.push(path);
  }
  return out;
}
let tracked = [];
try { tracked = execFileSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\0').filter(Boolean); } catch { /* not a git repository */ }
if (!existsSync(root)) { console.error(`factory-check: no such directory: ${root}`); process.exit(2); }
const files = walk();
const text = new Map(files.filter((f) => statSync(join(root, f)).size < 1024 * 1024 && !/\.(png|jpe?g|webp|gif|ttf|otf|mp4|jar|keystore|jks|p12)$/i.test(f)).map((f) => [f, readFileSync(join(root, f), 'utf8')]));
const has = (pattern) => files.some((f) => pattern.test(f));
if (!(has(/(^|\/)(app\.config\.[jt]s|pubspec\.yaml|AndroidManifest\.xml|Info\.plist)$|\.xcodeproj\//) || /"expo"\s*:/.test(text.get('app.json') ?? ''))) {
  console.error('factory-check: not a mobile app (no Expo, Flutter, Android or iOS configuration). Nothing scored.');
  process.exit(2);
}

const source = [...text].filter(([f]) => /\.(tsx?|jsx?|dart|kt|swift)$/.test(f) && !/(^|\/)(__tests__|test)\/|\.(test|spec)\./.test(f));
const config = [...text].filter(([f]) => /(app\.json|app\.config\.\w+|eas\.json|pubspec\.yaml|AndroidManifest\.xml|Info\.plist|build\.gradle(\.kts)?|google-services\.json|GoogleService-Info\.plist)$/.test(f));
const all = source.map(([, t]) => t).join('\n') + config.map(([, t]) => t).join('\n') + (text.get('package.json') ?? '');
const gates = {};
const fail = (gate, detail) => { gates[gate] ??= { status: 'fail', details: [] }; gates[gate].status = 'fail'; if (gates[gate].details.length < 8) gates[gate].details.push(detail); };
const gate = (name, status = 'pass') => { gates[name] ??= { status, details: [] }; };

// G1 and G2 need to know the other apps.
const registryPath = option('registry');
const registry = registryPath ? JSON.parse(readFileSync(resolve(registryPath), 'utf8')) : { apps: [] };
const others = registry.apps.filter((app) => app.id !== option('self'));
const flat = (value) => value.toLowerCase().replace(/[\s._-]/g, '');
const shared = new Set((registry.shared ?? []).map(flat));
for (const [file, content] of text) {
  content.split('\n').forEach((line, index) => {
    const haystack = flat(line);
    for (const app of others) {
      for (const value of [...(app.names ?? []), ...(app.bundleIds ?? []), ...(app.domains ?? [])]) {
        if (flat(value).length >= 5 && !shared.has(flat(value)) && haystack.includes(flat(value))) fail('G1 identity', `${file}:${index + 1} contains "${value}" of app "${app.id}"`);
      }
      for (const value of app.serviceIds ?? []) {
        if (!shared.has(flat(value)) && line.toLowerCase().includes(value.toLowerCase())) fail('G2 services', `${file}:${index + 1} uses a service id of app "${app.id}"`);
      }
    }
  });
}
gate('G1 identity', others.length ? 'pass' : 'not checked');
gate('G2 services', others.length ? 'pass' : 'not checked');

// G3: names the file and the kind, never the value.
const SECRETS = [['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/], ['live secret key', /\b(sk|rk)_live_[0-9A-Za-z]{10,}|\bsk-[A-Za-z0-9_-]{32,}/]];
for (const [file, content] of text) for (const [kind, pattern] of SECRETS) if (pattern.test(content)) fail('G3 secrets', `${file}: ${kind}`);
for (const file of tracked) if (/(^|\/)\.env(\.(?!example|sample|template)[\w.-]+)?$|\.(keystore|jks|p12|p8|mobileprovision)$/.test(file) && !/debug\.keystore$/.test(file)) fail('G3 secrets', `${file} is committed`);
gate('G3 secrets');

const TEMPLATE = [/Welcome to(\s|&nbsp;)+Expo/i, /com\.anonymous\./, /com\.example\./, /Flutter Demo Home Page/, /A new Flutter project/, /lorem ipsum/i, /\byour-(app|project|api)\b/i];
for (const [file, content] of [...source, ...config]) for (const pattern of TEMPLATE) { const found = pattern.exec(content); if (found) fail('G4 template', `${file}: "${found[0]}"`); }
gate('G4 template');

let listing = null;
try { listing = JSON.parse(text.get('store/listing.json')); } catch { fail('G5 store', 'store/listing.json is missing or not valid JSON'); }
if (listing) {
  if (!/^https:\/\//.test(listing.privacyPolicyUrl ?? '')) fail('G5 store', 'no privacyPolicyUrl');
  const limits = [['apple', 'name', 30], ['apple', 'promotionalText', 170], ['apple', 'description', 4000], ['google', 'title', 30], ['google', 'shortDescription', 80]];
  for (const [store, key, max] of limits) {
    const value = listing[store]?.[key];
    if (value !== undefined && [...value].length > max) fail('G5 store', `${store}.${key} is over ${max} characters`);
  }
  if (Buffer.byteLength(listing.apple?.keywords ?? '') > 100) fail('G5 store', 'apple.keywords is over 100 bytes');
}
if (/\b(createUserWithEmailAndPassword|signUp(WithPassword)?\s*\(|useSignUp\b|createAccount\s*\()/.test(all)) {
  if (!/\b(deleteAccount|deleteUser|delete_account)\b/i.test(all)) fail('G5 store', 'accounts can be created but not deleted in the app');
  if (!/^https:\/\//.test(listing?.accountDeletionUrl ?? '')) fail('G5 store', 'no accountDeletionUrl for Google Play');
}
if (/react-native-purchases|expo-iap|react-native-iap|in_app_purchase|BillingClient|\bStoreKit\b/.test(all) && !/restore(Purchases|Transactions|_purchases)|\.restore\(|AppStore\.sync/i.test(all)) fail('G5 store', 'purchases without a restore action');
gate('G5 store');

for (const [file, content] of config) {
  if (/usesCleartextTraffic\s*=\s*"true"|usesCleartextTraffic"?\s*:\s*true/.test(content)) fail('G6 transport', `${file}: cleartext traffic allowed`);
  if (/android:debuggable\s*=\s*"true"/.test(content) && !/(^|\/)debug\//.test(file)) fail('G6 transport', `${file}: debuggable`);
  if (/NSAllowsArbitraryLoads<\/key>\s*<true\/>|NSAllowsArbitraryLoads"?\s*:\s*true/.test(content)) fail('G6 transport', `${file}: arbitrary loads allowed`);
}
gate('G6 transport');

// Modularity findings feed the rubric; they are not a gate.
const modules = [];
const moduleRoot = /^((?:src\/)?modules\/[^/]+|packages\/[^/]+)\//;
for (const [file, content] of source) {
  const own = moduleRoot.exec(file)?.[1];
  for (const found of content.matchAll(/(?:from\s+|import\s+|require\(\s*)['"]([^'"]+)['"]/g)) {
    const target = found[1];
    const into = /(?:^|\/)modules\/([^/]+)\/(.+)$/.exec(target);
    if (into && basename(own ?? '') !== into[1] && !/^index(\.\w+)?$/.test(into[2])) modules.push(`${file}: deep import of module "${into[1]}" (${target})`);
    if (own && /^(@\/|(\.\.\/){2,})(app|screens)(\/|$)/.test(target)) modules.push(`${file}: module imports the app (${target})`);
  }
}

// G7 and G8: the app's own code against each sibling. Dependencies are never walked.
const SOURCE = /\.(tsx?|jsx?|dart|kt|swift)$/;
const meaningful = (body) => body.split('\n').map((l) => l.trim()).filter((l) => l.length >= 16 && !/^(import|export \*|\/\/|\*)/.test(l));
const share = (mine, theirs) => (mine.length ? mine.filter((l) => theirs.has(l)).length / mine.length : 0);
const words = (dir) => { try { const l = JSON.parse(readFileSync(join(dir, 'store/listing.json'), 'utf8')); return new Set(`${l.apple?.description ?? ''} ${l.google?.fullDescription ?? ''}`.toLowerCase().match(/\p{L}{4,}/gu) ?? []); } catch { return new Set(); } };
const siblings = argv.flatMap((arg, i) => (arg === '--compare' ? [resolve(argv[i + 1])] : []));
for (const sibling of siblings) {
  const theirs = new Set();
  const visit = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (SKIP.test(p.slice(sibling.length + 1))) continue; if (e.isDirectory()) visit(p); else if (SOURCE.test(e.name)) for (const l of meaningful(readFileSync(p, 'utf8'))) theirs.add(l); } };
  visit(sibling);
  const overlap = share(source.flatMap(([, t]) => meaningful(t)), theirs);
  if (overlap >= 0.6) fail('G7 distinct', `${Math.round(overlap * 100)}% of the app's lines also appear in ${basename(sibling)}`);
  const mine = words(root);
  const other = words(sibling);
  const same = [...mine].filter((w) => other.has(w)).length;
  const jaccard = same / (mine.size + other.size - same || 1);
  if (mine.size >= 8 && jaccard >= 0.7) fail('G7 distinct', `store description shares ${Math.round(jaccard * 100)}% of its words with ${basename(sibling)}`);
  for (const [file, content] of source) {
    if (!moduleRoot.test(file)) continue;
    const lines = meaningful(content);
    if (lines.length >= 5 && share(lines, theirs) >= 0.8) fail('G8 installed', `${file} is copied from ${basename(sibling)}: publish it as a package and install it`);
  }
}
gate('G7 distinct', siblings.length ? 'pass' : 'not checked');
gate('G8 installed', siblings.length ? 'pass' : 'not checked');

// G9: structures that get apps rejected.
const views = source.filter(([f]) => /(^|\/)(app|screens)\/(?!_layout)[^/]+\.(tsx|jsx)$/.test(f));
if (views.length && views.every(([, t]) => /<WebView\b/.test(t))) fail('G9 rejection', 'every screen is a web view (Apple 4.2 minimum functionality)');
for (const [file, content] of config) {
  for (const found of content.matchAll(/(NS\w+UsageDescription|\w+Permission)"?\s*(?:<\/key>\s*<string>|:\s*")([^"<]*)/g)) {
    if (found[2].trim().split(/\s+/).length < 4) fail('G9 rejection', `${file}: ${found[1]} does not say why ("${found[2]}")`);
  }
}
gate('G9 rejection');

const names = ['G1 identity', 'G2 services', 'G3 secrets', 'G4 template', 'G5 store', 'G6 transport', 'G7 distinct', 'G8 installed', 'G9 rejection'];
const failed = names.filter((name) => gates[name].status === 'fail');
if (argv.includes('--json')) console.log(JSON.stringify({ gates, modules, failed }));
else {
  for (const name of names) console.log(`${gates[name].status.padEnd(11)} ${name}${gates[name].details.map((d) => `\n              ${d}`).join('')}`);
  console.log(`modularity  ${modules.length} finding(s)${modules.map((m) => `\n              ${m}`).join('')}`);
  console.log('G7 is a signal only: a person still compares the experience with your other apps before submitting.');
}
process.exit(failed.length ? 1 : 0);
