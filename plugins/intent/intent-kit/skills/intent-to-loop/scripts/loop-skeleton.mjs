#!/usr/bin/env node
// Prints a Mermaid loop skeleton for an intent. No dependencies, no network, writes nothing.
// Usage: node loop-skeleton.mjs --pattern <id> --intent "<text>" [--max N] [--patience N]
//        node loop-skeleton.mjs --list
import { fileURLToPath } from 'node:url';

const HELP = `Usage:
  loop-skeleton.mjs --pattern <id> --intent "<text>" [--max N] [--patience N]
  loop-skeleton.mjs --list | --help

Prints a Mermaid loop for one of six patterns: a start node, one step, a done test, a progress check,
one limit decision that every continuing route passes through, and a terminal for each way to stop.
Offline, writes nothing to disk. The intent text is reduced to plain characters so it cannot break the diagram.

Options:
  --pattern ID    refine, build-test-fix, research, experiment, monitor or agent (see --list).
  --intent TEXT   The intent, shown in the start node (60 characters at most are kept).
  --max N         Round, step or run limit written into the limit decision: 1 to 100, default 5.
  --patience N    Rounds without progress before the loop stops and escalates: 1 to 10, default 2.
  --list          Show the patterns.

Output: the diagram on stdout; errors on stderr.
Exit codes: 0 ok, 2 usage error (unknown pattern, option or value out of range).

Examples:
  node scripts/loop-skeleton.mjs --list
  node scripts/loop-skeleton.mjs --pattern refine --intent "Draft a launch brief" --max 4 > loop.mmd
`;

const HEADER = (title, desc) => [
  '%% intent-loop',
  'flowchart TD',
  `  accTitle: ${title}`,
  `  accDescr: ${desc}`,
];

/** Every pattern routes every continuing edge through one limit decision. */
export const PATTERNS = {
  refine: {
    summary: 'draft, critique, revise until every done criterion is met',
    lines: (v) => [
      ...HEADER('Refine loop', 'Draft or revise, check against the done criteria, and stop on success, stall, limit or escalation.'),
      `  start(["Intent: ${v.intent}"]) --> step["Draft or revise: change one thing"]`,
      '  step --> count["Round plus one"]',
      '  count --> check{"Every done criterion met?"}',
      '  check -->|"yes"| done(["Stop: done, deliver the result"])',
      '  check -->|"no"| better{"Better than last round?"}',
      `  better -->|"no, ${v.patience} rounds in a row"| stalled(["Stop: stalled, escalate to the owner"])`,
      `  better -->|"yes"| limit{"Round ${v.max} reached or budget spent?"}`,
      '  limit -->|"yes"| out(["Stop: limit reached, report the best result"])',
      '  limit -->|"no"| step',
    ],
  },
  'build-test-fix': {
    summary: 'change, run the checks, fix, until the checks pass and the intent is met',
    lines: (v) => [
      ...HEADER('Build, test and fix loop', 'Make the smallest change, run the checks, and stop on success, repeated failure, limit or escalation.'),
      `  start(["Intent: ${v.intent}"]) --> change["Make the smallest change toward the goal"]`,
      '  change --> run["Run the checks"]',
      '  run --> pass{"All checks pass?"}',
      '  pass -->|"yes"| meets{"Meets the intent, not only the checks?"}',
      '  meets -->|"yes"| done(["Stop: done, deliver the change"])',
      '  meets -->|"no"| limit',
      '  pass -->|"no"| same{"Same failure as last round?"}',
      `  same -->|"yes, ${v.patience} rounds in a row"| stalled(["Stop: stalled, escalate with the failure log"])`,
      `  same -->|"no"| limit{"Round ${v.max} reached or budget spent?"}`,
      '  limit -->|"yes"| out(["Stop: limit reached, report what passes and what fails"])',
      '  limit -->|"no"| change',
    ],
  },
  research: {
    summary: 'ask, gather evidence, find gaps, until the question is answered',
    lines: (v) => [
      ...HEADER('Research loop', 'Gather evidence, check coverage against the question, and stop on coverage, no new evidence, limit or escalation.'),
      `  start(["Intent: ${v.intent}"]) --> gather["Gather evidence for the biggest open gap"]`,
      '  gather --> judge["Judge each item by its own source"]',
      '  judge --> covered{"Question answered with enough evidence?"}',
      '  covered -->|"yes"| done(["Stop: answered, write up with sources and limits"])',
      '  covered -->|"no"| newinfo{"Did this round add new evidence?"}',
      `  newinfo -->|"no, ${v.patience} rounds in a row"| stalled(["Stop: no new evidence, escalate the open gaps"])`,
      `  newinfo -->|"yes"| limit{"Round ${v.max} reached or budget spent?"}`,
      '  limit -->|"yes"| out(["Stop: limit reached, report findings and gaps"])',
      '  limit -->|"no"| gather',
    ],
  },
  experiment: {
    summary: 'hypothesis, run, measure, decide, until the metric target is met',
    lines: (v) => [
      ...HEADER('Experiment loop', 'State a hypothesis, run it, measure, and stop on the target, a stall, the limit or an unsafe result.'),
      `  start(["Intent: ${v.intent}"]) --> hypo["State one hypothesis and its success metric"]`,
      '  hypo --> guard{"Safe to run within the guardrails?"}',
      '  guard -->|"no"| unsafe(["Stop: guardrail tripped, escalate to the owner"])',
      '  guard -->|"yes"| run["Run the experiment and measure"]',
      '  run --> target{"Target met with the stated window and unit?"}',
      '  target -->|"yes"| done(["Stop: target met, report the evidence"])',
      '  target -->|"no"| learn{"Did we learn something new?"}',
      `  learn -->|"no, ${v.patience} rounds in a row"| stalled(["Stop: stalled, escalate the results"])`,
      `  learn -->|"yes"| limit{"Experiment ${v.max} reached or budget spent?"}`,
      '  limit -->|"yes"| out(["Stop: limit reached, report what was learned"])',
      '  limit -->|"no"| hypo',
    ],
  },
  monitor: {
    summary: 'observe on a schedule, compare with the target, act or alert, until retired',
    lines: (v) => [
      ...HEADER('Monitoring loop', 'Observe on a schedule, compare with the target, alert a human on drift, and stop at the run limit or on retirement.'),
      `  start(["Intent: ${v.intent}"]) --> observe["Observe: read the metric for the stated window"]`,
      '  observe --> compare{"Within the target range?"}',
      '  compare -->|"yes"| quiet["Record the reading, no action"]',
      '  compare -->|"no"| alert(["Stop: drift, alert the owner with the reading"])',
      `  quiet --> limit{"Run ${v.max} reached or loop retired?"}`,
      '  limit -->|"yes"| out(["Stop: retired, report the readings"])',
      '  limit -->|"no"| wait["Wait for the next scheduled run"]',
      '  wait --> observe',
      `  observe -.->|"error ${v.patience} runs in a row"| broken(["Stop: source unreadable, escalate to the owner"])`,
    ],
  },
  agent: {
    summary: 'plan, act, observe, with a gate before any external action',
    lines: (v) => [
      ...HEADER('Agent loop', 'Plan one step, act inside the guardrails, observe, and stop on success, stall, limit or a human decision.'),
      `  start(["Intent: ${v.intent}"]) --> plan["Plan the next step toward the goal"]`,
      '  plan --> gate{"Needs an external or irreversible action?"}',
      '  gate -->|"yes"| ask(["Stop: ask the owner to authorise this action"])',
      '  gate -->|"no"| act["Act inside the guardrails"]',
      '  act --> observe["Observe the result"]',
      '  observe --> goal{"Intent met by the evidence?"}',
      '  goal -->|"yes"| done(["Stop: done, report the evidence"])',
      '  goal -->|"no"| moved{"Closer to the goal than last step?"}',
      `  moved -->|"no, ${v.patience} steps in a row"| stalled(["Stop: stalled, escalate with what was tried"])`,
      `  moved -->|"yes"| limit{"Step ${v.max} reached or budget spent?"}`,
      '  limit -->|"yes"| out(["Stop: limit reached, report progress"])',
      '  limit -->|"no"| plan',
    ],
  },
};

/** Reduces free text to plain characters so it cannot break out of a Mermaid label. */
export function safeIntent(text) {
  const plain = String(text ?? '').replace(/[^\p{L}\p{N} .,:'/+-]/gu, ' ').replace(/['"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return plain || 'state the intent here';
}

export function skeleton(pattern, { intent, max = 5, patience = 2 } = {}) {
  const entry = PATTERNS[pattern];
  if (!entry) throw new Error(`unknown pattern "${pattern}"; use one of: ${Object.keys(PATTERNS).join(', ')}`);
  for (const [name, value, low, high] of [['max', max, 1, 100], ['patience', patience, 1, 10]]) {
    if (!Number.isInteger(value) || value < low || value > high) throw new Error(`--${name} must be a whole number from ${low} to ${high}`);
  }
  const lines = entry.lines({ intent: safeIntent(intent), patience, max });
  lines.push(`  %% budget: set a time or cost budget and name who authorised it`);
  return lines.join('\n') + '\n';
}

function parse(argv) {
  const options = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--list') options.list = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (['--pattern', '--intent', '--max', '--patience'].includes(arg)) {
      if (i + 1 >= argv.length) throw new Error(`${arg} needs a value`);
      options[arg.slice(2)] = argv[i += 1];
    } else throw new Error(`unknown argument "${arg}". Run with --help for the options.`);
  }
  return options;
}

function main(argv) {
  let options;
  try { options = parse(argv); } catch (error) { console.error(error.message); return 2; }
  if (options.help) { process.stdout.write(HELP); return 0; }
  if (options.list) {
    for (const [id, { summary }] of Object.entries(PATTERNS)) console.log(`${id.padEnd(15)} ${summary}`);
    return 0;
  }
  if (!options.pattern) {
    console.error('Error: --pattern is required. Choose one of: ' + Object.keys(PATTERNS).join(', ') + '. Run with --help for usage.');
    return 2;
  }
  try {
    const numeric = (value, fallback) => (value === undefined ? fallback : Number(value));
    process.stdout.write(skeleton(options.pattern, { intent: options.intent, max: numeric(options.max, 5), patience: numeric(options.patience, 2) }));
    return 0;
  } catch (error) { console.error(error.message); return 2; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
