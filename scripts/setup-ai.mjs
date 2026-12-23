import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

import { capabilities } from './ai-catalog.mjs';
import { describePlan, parseFlags, parseSelection, usage } from './ai-cli.mjs';
import { applySetup, planSetup } from './ai-setup.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));

async function ask(prompt) {
  const chosen = await prompt.question('AI capabilities: none, text, transcription or text,transcription [none]: ');
  const names = chosen
    .split(',')
    .map((name) => name.trim().toLowerCase())
    .filter((name) => name && name !== 'none');
  const unknown = names.find((name) => !Object.hasOwn(capabilities, name));
  if (unknown) {
    throw new Error(`Unknown capability "${unknown}". Choose from: ${Object.keys(capabilities).join(', ')}.`);
  }

  const lists = {};
  for (const capability of names) {
    const { label, providers } = capabilities[capability];
    lists[capability] =
      (await prompt.question(`${label} providers (${Object.keys(providers).join(', ')}) [openai]: `)) || 'openai';
  }

  return parseSelection(lists);
}

const confirmed = async (prompt) =>
  !prompt || /^y(es)?$/i.test((await prompt.question('Apply these changes? [y/N]: ')).trim());

const writable = (plan, flags) => plan.conflicts.length === 0 && plan.changes.length > 0 && !flags.dryRun;

function runInstall() {
  if (spawnSync('bun', ['install'], { cwd: root, stdio: 'inherit' }).status !== 0) {
    throw new Error('bun install failed. The files are written; fix the error, then run bun install.');
  }
}

function install(plan, enabled) {
  if (!plan.dependencies.some(({ action }) => action === 'add')) {
    return;
  }

  if (enabled) {
    runInstall();
  } else {
    console.log('Run bun install to install the added dependencies and update the lockfile.');
  }
}

async function main(flags, prompt) {
  const plan = await planSetup(root, flags.selection ?? (await ask(prompt)));
  console.log(describePlan(plan).join('\n'));
  process.exitCode = Number(plan.conflicts.length > 0);
  if (!writable(plan, flags) || !(await confirmed(prompt))) {
    return;
  }

  await applySetup(root, plan);
  console.log('Applied. Generated files are project code; see docs/recipes/ai.md for configuration and ownership.');
  install(plan, flags.install);
}

let prompt;
try {
  const flags = parseFlags(process.argv.slice(2), process.stdin.isTTY);
  if (flags.help) {
    console.log(usage);
  } else {
    prompt = flags.selection ? undefined : createInterface({ input: process.stdin, output: process.stdout });
    await main(flags, prompt);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  prompt?.close();
}
