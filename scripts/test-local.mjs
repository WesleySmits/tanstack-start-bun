import { spawnSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';

import { declaresGlobalTypes, nodeTestSteps, parseChanges, selectNodeTests, selectVitest } from './test-selection.mjs';

const base = process.env.CHECK_BASE || 'origin/main';

function git(...args) {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  if (result.status !== 0) {
    console.error(result.stderr.trim());
    console.error(`test:local cannot select tests against ${base}. Fetch it or set CHECK_BASE.`);
    process.exit(1);
  }

  return result.stdout;
}

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit' });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function globalTypes(path) {
  try {
    return declaresGlobalTypes(path, readFileSync(path, 'utf8'));
  } catch {
    return true;
  }
}

function globalTypesAtBase(path) {
  const result = spawnSync('git', ['show', `${mergeBase}:./${path}`], { encoding: 'utf8' });

  return result.status !== 0 || declaresGlobalTypes(path, result.stdout);
}

const mergeBase = git('merge-base', 'HEAD', base).trim();
const changes = parseChanges(
  git('diff', '-z', '--name-status', '--no-renames', '--relative', mergeBase),
  git('ls-files', '-z', '--others', '--exclude-standard'),
).map((change) => ({
  ...change,
  globalTypes:
    change.status !== 'D' && (globalTypes(change.path) || (change.status !== 'A' && globalTypesAtBase(change.path))),
}));
const since = `${base} (${mergeBase.slice(0, 7)})`;
const vitest = selectVitest(changes);

if (vitest.mode === 'none') {
  console.log(`Vitest skipped: no src changes since ${since}.`);
} else if (vitest.mode === 'all') {
  console.log(`Vitest runs every test: ${vitest.reason}.`);
  run('vitest', ['run']);
} else {
  // `related` treats every positional argument as a file and passes with no matches.
  console.log(`Vitest runs tests related to ${String(vitest.files.length)} src files changed since ${since}.`);
  run('vitest', ['related', '--run', ...vitest.files]);
}

function readTestNodeSteps() {
  const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
  try {
    return { steps: nodeTestSteps(scripts['test:node'], (pattern) => globSync(pattern)) };
  } catch (error) {
    return { reason: error instanceof Error ? error.message : String(error) };
  }
}

const { steps, reason } = readTestNodeSteps();
const node = steps
  ? selectNodeTests(
      steps.flatMap(({ files }) => files),
      changes,
    )
  : { mode: 'all', reason };

if (node.mode === 'all') {
  console.log(`Node tests run every file: ${node.reason}.`);
  run('bun', ['run', 'test:node']);
} else if (node.files.length === 0) {
  console.log(`Node tests skipped: no Node test inputs changed since ${since}.`);
} else {
  for (const test of node.unmapped) {
    console.log(`Node tests always run ${test}: add its inputs to nodeTestInputs in scripts/test-selection.mjs.`);
  }

  console.log(`Node tests run ${String(node.files.length)} files reached by changes since ${since}:`);
  for (const { flags, files } of steps) {
    const selected = files.filter((file) => node.files.includes(file));
    if (selected.length) {
      console.log(selected.map((file) => `  ${file}`).join('\n'));
      run(process.execPath, ['test', ...flags, ...selected]);
    }
  }
}
