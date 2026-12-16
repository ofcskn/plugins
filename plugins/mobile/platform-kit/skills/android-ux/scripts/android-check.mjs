#!/usr/bin/env node
// Checks the screen an Android device or emulator is showing: touch targets, labels, and screenshots
// across dark mode, large text and rotation. Needs adb. Works for any app technology.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const HELP = `Usage: node android-check.mjs [--serial <id>] [--out <dir>] [--package <app id>] [--variants]

Open the screen to check on the device first.

  (default)   report small and unlabelled touch targets and save one screenshot; changes nothing
  --variants  also capture dark theme, 200% text and landscape. Changes those three settings on
              the device and restores them afterwards: use an emulator or your own test device
  --package   only report elements of this app

Exit codes: 0 no finding, 1 findings, 2 usage or device error.`;

const argv = process.argv.slice(2);
if (argv.includes('--help')) { console.log(HELP); process.exit(0); }
const option = (name, fallback) => { const at = argv.indexOf(`--${name}`); return at >= 0 ? argv[at + 1] : fallback; };
const serial = option('serial');
const out = resolve(option('out', 'android-check'));
const appId = option('package');

const adb = (args, binary = false) => execFileSync('adb', [...(serial ? ['-s', serial] : []), ...args], { encoding: binary ? 'buffer' : 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 60000, stdio: ['ignore', 'pipe', 'pipe'] });
const shell = (...args) => adb(['shell', ...args]).trim();
const pause = () => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2500);

function findings() {
  const dump = adb(['exec-out', 'uiautomator', 'dump', '/dev/tty']);
  const override = /Override density:\s*(\d+)/.exec(shell('wm', 'density'));
  const density = Number(override?.[1] ?? /density:\s*(\d+)/.exec(shell('wm', 'density'))?.[1]);
  if (!density || !dump.includes('<node')) throw new Error('could not read the screen; is it unlocked and is a window open?');

  // Build the tree so that a label on a child counts for its clickable parent.
  const root = { children: [], attrs: {} };
  const stack = [root];
  for (const tag of dump.matchAll(/<node\b([^>]*?)(\/?)>|<\/node>/g)) {
    if (tag[0] === '</node>') { stack.pop(); continue; }
    const node = { attrs: Object.fromEntries([...tag[1].matchAll(/([\w-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]])), children: [] };
    stack.at(-1).children.push(node);
    if (!tag[2]) stack.push(node);
  }
  const labelled = (node) => Boolean(node.attrs.text || node.attrs['content-desc'] || node.children.some(labelled));
  const result = [];
  const visit = (node) => {
    const { attrs } = node;
    if ((attrs.clickable === 'true' || attrs['long-clickable'] === 'true') && (!appId || attrs.package === appId)) {
      const [x1, y1, x2, y2] = (attrs.bounds?.match(/\d+/g) ?? []).map(Number);
      const width = Math.round(((x2 - x1) * 160) / density);
      const height = Math.round(((y2 - y1) * 160) / density);
      const what = attrs['content-desc'] || attrs.text || attrs['resource-id'] || attrs.class;
      if (width > 0 && height > 0 && (width < 48 || height < 48)) result.push(`small-target    ${width}x${height} dp (minimum 48x48)  ${what}  ${attrs.bounds}`);
      if (!labelled(node)) result.push(`no-label        nothing for TalkBack to read  ${attrs.class}  ${attrs.bounds}`);
    }
    node.children.forEach(visit);
  };
  visit(root);
  return result;
}

function screenshot(name) {
  writeFileSync(join(out, `${name}.png`), adb(['exec-out', 'screencap', '-p'], true));
  console.log(`screenshot      ${join(out, `${name}.png`)}`);
}

try {
  adb(['get-state']);
  mkdirSync(out, { recursive: true });
  const all = findings();
  screenshot('default');

  if (argv.includes('--variants')) {
    const before = {
      night: /yes/i.test(shell('cmd', 'uimode', 'night')) ? 'yes' : /auto/i.test(shell('cmd', 'uimode', 'night')) ? 'auto' : 'no',
      font: shell('settings', 'get', 'system', 'font_scale'),
      auto: shell('settings', 'get', 'system', 'accelerometer_rotation'),
      rotation: shell('settings', 'get', 'system', 'user_rotation'),
    };
    const restore = (key, value) => (value === 'null' ? shell('settings', 'delete', 'system', key) : shell('settings', 'put', 'system', key, value));
    try {
      shell('cmd', 'uimode', 'night', 'yes'); pause(); screenshot('dark');
      shell('cmd', 'uimode', 'night', before.night);
      shell('settings', 'put', 'system', 'font_scale', '2.0'); pause(); screenshot('text-200');
      for (const line of findings()) if (!all.includes(line)) all.push(`${line}  (at 200% text)`);
      restore('font_scale', before.font);
      shell('settings', 'put', 'system', 'accelerometer_rotation', '0');
      shell('settings', 'put', 'system', 'user_rotation', '1'); pause(); screenshot('landscape');
    } finally {
      shell('cmd', 'uimode', 'night', before.night);
      restore('font_scale', before.font);
      restore('user_rotation', before.rotation);
      restore('accelerometer_rotation', before.auto);
      console.log('Device settings restored.');
    }
  }
  console.log(all.length ? all.join('\n') : 'No small or unlabelled touch target on this screen.');
  console.log('Look at the screenshots for clipped text, overlap with system bars and unreadable colours.');
  process.exit(all.length ? 1 : 0);
} catch (error) {
  console.error(`android-check: ${String(error.stderr || error.message).trim()}`);
  process.exit(2);
}
