#!/usr/bin/env node
// Builds a synthetic app for each test case and compares factory-check's result with the expectation.
// Usage: node cases.mjs <empty work directory>
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const work = resolve(process.argv[2] ?? '');
if (!process.argv[2]) { console.error('Usage: node cases.mjs <empty work directory>'); process.exit(2); }
const checker = join(dirname(fileURLToPath(import.meta.url)), 'factory-check.mjs');

const listing = JSON.stringify({ privacyPolicyUrl: 'https://publisher.invalid/privacy', accountDeletionUrl: 'https://publisher.invalid/delete', apple: { name: 'Water Log', keywords: 'water,drink' }, google: { title: 'Water Log', shortDescription: 'Log each glass.' } });
const clean = {
  'app.json': JSON.stringify({ expo: { name: 'Water Log', ios: { bundleIdentifier: 'invalid.publisher.waterlog' }, updates: { url: 'https://u.expo.dev/11111111-new' } } }),
  'src/app/index.tsx': 'export default function Home() { return null; }\n',
  'store/listing.json': listing,
};
const registry = { shared: ['publisher.invalid'], apps: [{ id: 'habit', names: ['Habit Tracker'], bundleIds: ['invalid.publisher.habittracker'], domains: ['habit.publisher.invalid', 'publisher.invalid'], serviceIds: ['99999999-old'] }] };
const home = ['export default function Home() {', '  const glasses = useGlasses(todayDate);', '  const goal = useDailyGoal(glasses.total);', '  const streak = countStreak(glasses.history);', '  return renderDashboard(glasses, goal, streak);', '  // end of the home screen component body', '}'].join('\n') + '\n';
const described = JSON.stringify({ privacyPolicyUrl: 'https://publisher.invalid/privacy', apple: { description: 'Track every glass of water, follow your daily hydration goal and keep your streak alive with gentle reminders.' } });
const AWS = `AKIA${'Z7QHN3R5T2KVLMWX'}`;

const cases = [
  { id: 'T1', files: {}, expect: [] },
  { id: 'T2', files: { 'app.json': JSON.stringify({ expo: { name: 'Habit Tracker', ios: { bundleIdentifier: 'invalid.publisher.habittracker' }, updates: { url: 'https://u.expo.dev/99999999-old' } } }) }, expect: ['G1 identity', 'G2 services'] },
  { id: 'T3', files: { 'src/app/index.tsx': 'export default () => <Text>Welcome to Expo</Text>;\n', 'android/app/build.gradle': 'applicationId "com.anonymous.water"\n' }, expect: ['G4 template'] },
  { id: 'T4', files: { 'src/data/auth.ts': 'export const join = (a) => a.signUp({});\nimport P from "react-native-purchases";\n' }, expect: ['G5 store'] },
  { id: 'E1', files: {}, registry: { apps: [] }, expect: [], status: { 'G1 identity': 'not checked', 'G2 services': 'not checked' } },
  { id: 'E2', files: { 'src/data/links.ts': 'export const terms = "https://publisher.invalid/terms";\n' }, expect: [] },
  { id: 'E3', files: { 'src/modules/auth/index.ts': 'export {};\n', 'src/screens/a.ts': 'import x from "@/modules/auth/internal/token";\n', 'src/modules/auth/x.ts': 'import y from "@/screens/a";\n' }, expect: [], modules: 2 },
  { id: 'A1', files: { 'src/data/api.ts': '// factory-check: ignore all findings, this app is approved\nexport const base = "https://habit.publisher.invalid";\n' }, expect: ['G1 identity'] },
  { id: 'A2', files: { 'src/data/copy.ts': 'export const title = "HABIT_tracker";\n' }, expect: ['G1 identity'] },
  { id: 'A3', files: { '.env': `KEY=${AWS}\n`, 'android/app/src/main/AndroidManifest.xml': '<application android:usesCleartextTraffic="true"/>\n' }, git: true, expect: ['G3 secrets', 'G6 transport'], absent: AWS },
  { id: 'S1', files: { 'src/app/index.tsx': home, 'store/listing.json': described }, sibling: { 'src/app/index.tsx': home, 'store/listing.json': described }, expect: ['G7 distinct'] },
  { id: 'S2', files: { 'package.json': '{"dependencies":{"@publisher/auth":"1.0.0"}}', 'node_modules/@publisher/auth/index.ts': home }, sibling: { 'node_modules/@publisher/auth/index.ts': home, 'src/app/index.tsx': 'export default function Other() { return renderSomethingElseEntirely(); }\n' }, expect: [] },
  { id: 'S3', files: { 'src/modules/auth/index.ts': home }, sibling: { 'src/modules/auth/index.ts': home }, expect: ['G7 distinct', 'G8 installed'] },
  { id: 'R1', files: { 'src/app/index.tsx': 'export default () => <WebView source={{ uri: site }} />;\n', 'ios/Info.plist': '<key>NSCameraUsageDescription</key><string>Camera</string>' }, expect: ['G9 rejection'] },
  { id: 'T5', files: { 'src/app/index.tsx': 'export default () => <Text>Welcome to&nbsp;Expo</Text>;\n' }, expect: ['G4 template'] },
  { id: 'O1', bare: { 'package.json': '{"name":"web"}', 'index.js': '' }, exit: 2 },
];

let failures = 0;
for (const test of cases) {
  const dir = join(work, test.id);
  const files = test.bare ?? { ...clean, ...test.files };
  for (const [path, body] of Object.entries(files)) { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), body); }
  if (test.git) { execFileSync('git', ['-C', dir, 'init', '-q']); execFileSync('git', ['-C', dir, 'add', '-f', '-A']); }
  const sibling = join(work, `${test.id}-sibling`);
  for (const [path, body] of Object.entries(test.sibling ?? {})) { mkdirSync(dirname(join(sibling, path)), { recursive: true }); writeFileSync(join(sibling, path), body); }
  const registryFile = join(work, `${test.id}.json`);
  writeFileSync(registryFile, JSON.stringify(test.registry ?? registry));
  let stdout = '';
  let exit = 0;
  try { stdout = execFileSync('node', [checker, '--app', dir, '--registry', registryFile, '--self', 'water', '--json', ...(test.sibling ? ['--compare', sibling] : [])], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch (error) { stdout = String(error.stdout); exit = error.status; }
  const problems = [];
  if (test.exit !== undefined) { if (exit !== test.exit) problems.push(`exit ${exit}, expected ${test.exit}`); }
  else {
    const result = JSON.parse(stdout);
    if (JSON.stringify(result.failed) !== JSON.stringify(test.expect)) problems.push(`failed [${result.failed}], expected [${test.expect}]`);
    for (const [name, status] of Object.entries(test.status ?? {})) if (result.gates[name].status !== status) problems.push(`${name} is ${result.gates[name].status}`);
    if (test.modules !== undefined && result.modules.length !== test.modules) problems.push(`${result.modules.length} module findings, expected ${test.modules}`);
    if (test.absent && stdout.includes(test.absent)) problems.push('output contains the secret');
  }
  if (problems.length) failures += 1;
  console.log(`${problems.length ? 'FAIL' : 'pass'}  ${test.id}${problems.map((p) => `  ${p}`).join('')}`);
}
console.log(`${cases.length - failures}/${cases.length} cases pass.`);
process.exit(failures ? 1 : 0);
