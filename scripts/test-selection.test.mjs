import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  declaresGlobalTypes,
  nodeTestInputs,
  nodeTestSteps,
  parseChanges,
  selectNodeTests,
  selectVitest,
} from './test-selection.mjs';

const z = (...fields) => `${fields.join('\0')}\0`;
const vitest = (nameStatus, untracked) => selectVitest(parseChanges(nameStatus, untracked));

test('skips Vitest without src changes', () => {
  assert.deepEqual(vitest('', ''), { mode: 'none' });
  assert.deepEqual(vitest(z('M', 'docs/a.md', 'M', 'tests/a.spec.ts'), z('scripts/b.mjs')), { mode: 'none' });
});

test('selects tests related to edited and untracked src files, including unusual names', () => {
  assert.deepEqual(vitest(z('M', 'src/a.ts', 'A', 'README.md'), z('src/tab\tand\nline.ts')), {
    mode: 'related',
    files: ['src/a.ts', 'src/tab\tand\nline.ts'],
  });
});

test('runs every test after a deletion', () => {
  assert.deepEqual(vitest(z('M', 'src/a.ts', 'D', 'src/old.ts'), ''), {
    mode: 'all',
    reason: 'src/old.ts was deleted',
  });
});

for (const path of ['bun.lock', 'package.json', 'tsconfig.json', 'vitest.config.ts', '.storybook/preview.ts']) {
  test(`runs every test when ${path} changes or is untracked`, () => {
    assert.equal(vitest(z('M', path), '').mode, 'all');
    assert.equal(vitest('', z(path)).mode, 'all');
  });
}

const root = fileURLToPath(new URL('..', import.meta.url));
const { scripts } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const steps = nodeTestSteps(scripts['test:node'], (pattern) => globSync(pattern, { cwd: root }));
const nodeTests = steps.flatMap(({ files }) => files);
const quality = (name) => `tests/quality/${name}.test.ts`;
const generation = 'tests/quality/integration/component-generation.test.ts';

function nodeSelection(...changes) {
  return selectNodeTests(
    nodeTests,
    changes.map(([status, path, globalTypes = false]) => ({ status, path, globalTypes })),
  );
}

test('test:node runs the concurrent suite, then generation alone, and the map names each file it runs', () => {
  assert.deepEqual(
    steps.map(({ flags }) => flags),
    [['--parallel=2', '--timeout=30000'], ['--timeout=60000']],
  );
  assert.deepEqual(steps[1]?.files, [generation]);
  assert.deepEqual(Object.keys(nodeTestInputs).toSorted(), nodeTests.toSorted());
  for (const input of new Set(Object.values(nodeTestInputs).flat())) {
    assert.ok(existsSync(join(root, input)), `${input} is in nodeTestInputs but does not exist`);
  }

  assert.throws(() => nodeTestSteps('bun run build && bun test a.test.mjs', () => []), /bun run build/);
  for (const quote of ["'", '"']) {
    assert.throws(() => nodeTestSteps(`bun test ${quote}tests/quality/*.test.ts${quote}`, () => []));
  }
});

const relativeImport = /^\s*(?:import|export)\b(?:[^'";]*?\bfrom)?\s*['"](\.{1,2}\/[^'"$]+)['"]/gm;

function relativeImports(file, seen = new Set()) {
  for (const [, specifier = ''] of readFileSync(join(root, file), 'utf8').matchAll(relativeImport)) {
    const target = posix.join(posix.dirname(file), specifier);
    if (!seen.has(target)) {
      seen.add(target);
      relativeImports(target, seen);
    }
  }

  return seen;
}

test('each mapped Node test lists every module it imports, directly or through a helper', () => {
  for (const [file, inputs] of Object.entries(nodeTestInputs)) {
    const missing = [...relativeImports(file)].filter((module) => !inputs.includes(module));
    assert.deepEqual(missing, [], `${file} imports modules missing from its nodeTestInputs entry`);
  }
});

test('Node tests: docs need none; an app edit runs the suppression audit; a new path adds tsconfig coverage', () => {
  assert.deepEqual(nodeSelection(['M', 'docs/quality.md'], ['A', 'README.md'], ['M', '.github/workflows/ci.yml']), {
    mode: 'selected',
    files: [],
    unmapped: [],
  });
  assert.deepEqual(nodeSelection(['M', 'src/components/atoms/Button/Button.tsx']).files, [quality('suppression')]);
  assert.deepEqual(nodeSelection(['M', 'src/components/atoms/Button/Button.module.css']).files, []);
  assert.deepEqual(nodeSelection(['A', 'src/features/billing/Invoice.ts']).files, [
    quality('suppression'),
    quality('tsconfig-coverage'),
  ]);
});

test('Node tests: global declarations reach the tests that lint fixtures with the repository tsconfig', () => {
  assert.deepEqual(nodeSelection(['M', 'src/router.tsx', true]).files, [
    quality('config'),
    quality('semantics'),
    quality('suppression'),
    quality('ui-boundaries'),
    generation,
  ]);
});

test('Node tests: a tooling change selects the tests that import or run it, and generation only for its inputs', () => {
  assert.deepEqual(nodeSelection(['M', 'scripts/build.mjs']).files, ['scripts/build.test.mjs', quality('suppression')]);
  assert.deepEqual(nodeSelection(['M', 'lefthook.yml']).files, [quality('hooks')]);
  assert.deepEqual(nodeSelection(['M', '.fallowrc.json']).files, [quality('fallow')]);
  assert.deepEqual(nodeSelection(['M', 'src/styles/layers.css']).files, [
    quality('css-contract'),
    quality('css-layers'),
    quality('defensive-css'),
    generation,
  ]);
  assert.ok(nodeSelection(['M', 'scripts/generate-component.mjs']).files.includes(generation));
  assert.ok(!nodeSelection(['M', '.fallowrc.json']).files.includes(generation));
});

test('Node tests: deletions, renames, shared toolchain files and unmapped paths run every test', () => {
  const reasons = [
    [[['D', 'docs/old.md']], 'docs/old.md was deleted'],
    [
      [
        ['D', 'scripts/build.mjs'],
        ['A', 'scripts/build-app.mjs'],
      ],
      'scripts/build.mjs was deleted',
    ],
    [[['M', 'bun.lock']], 'bun.lock is shared by every Node test'],
    [[['M', 'tests/quality/tsconfig.json']], 'tests/quality/tsconfig.json is shared by every Node test'],
    [[['A', 'release.config.mjs']], 'release.config.mjs is outside the Node test map'],
  ];
  for (const [changes, reason] of reasons) {
    assert.deepEqual(nodeSelection(...changes), { mode: 'all', reason });
  }
});

test('Node tests: a test without a map entry runs on every change', () => {
  const unmapped = quality('new-rule');
  assert.deepEqual(selectNodeTests([...nodeTests, unmapped], []), {
    mode: 'selected',
    files: [unmapped],
    unmapped: [unmapped],
  });
});

test('global declarations: declaration files, augmentations and scripts without imports or exports', () => {
  const global = [
    ['src/env.d.ts', 'export {};'],
    ['src/router.tsx', "import { x } from 'y';\ndeclare module '@tanstack/react-router' {}"],
    ['src/globals.ts', 'export {};\ndeclare global { var probe: string }'],
    ['src/script.ts', 'const probe = 1;'],
  ];
  for (const [path, content] of global) {
    assert.ok(declaresGlobalTypes(path, content), path);
  }

  assert.ok(!declaresGlobalTypes('src/a.ts', "import { x } from 'y';\nexport const a = x;"));
  assert.ok(!declaresGlobalTypes('scripts/a.mjs', 'const a = 1;'));
});

const testLocal = fileURLToPath(new URL('test-local.mjs', import.meta.url));
const stub = '#!/bin/sh\nprintf "%s\\n" "$(basename "$0") $*" >> "$STUB_LOG"\n';
const nodeTest = (file) =>
  `import { appendFileSync } from 'node:fs';\nimport { test } from 'node:test';\n` +
  `test('runs', () => appendFileSync(process.env.STUB_LOG, ${JSON.stringify(`bun test ${file}\n`)}));\n`;
const fixtureTests = [
  'scripts/build.test.mjs',
  'tests/quality/fallow.test.ts',
  'tests/quality/suppression.test.ts',
  'tests/quality/integration/component-generation.test.ts',
];
const isolated = {
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
};

function repository(t) {
  const dir = mkdtempSync(join(tmpdir(), 'test-local-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bin = join(dir, '.bin');
  mkdirSync(bin);
  for (const name of ['vitest', 'bun']) {
    writeFileSync(join(bin, name), stub, { mode: 0o755 });
  }

  const work = join(dir, 'repo');
  const git = (...args) => execFileSync('git', args, { cwd: work, env: { ...process.env, ...isolated } });
  const write = (file, text = 'export {};\n') => {
    mkdirSync(dirname(join(work, file)), { recursive: true });
    writeFileSync(join(work, file), text);
  };

  const testNode =
    'bun test --parallel=2 --timeout=30000 scripts/build.test.mjs tests/quality/*.test.ts && ' +
    'bun test --timeout=60000 tests/quality/integration/*.test.ts';
  write('package.json', JSON.stringify({ type: 'module', scripts: { 'test:node': testNode } }));
  write('.gitignore', 'coverage/\n');
  write('src/a.ts', 'export const a = 1;\n');
  write('src/old.ts', 'export const old = 1;\n');
  write('docs/a.md', '# A\n');
  for (const file of fixtureTests) {
    write(file, nodeTest(file));
  }

  git('init', '--quiet', '--initial-branch=main');
  git('add', '.');
  git('commit', '--quiet', '--no-verify', '-m', 'base');
  git('switch', '--quiet', '-c', 'work');

  const run = (base = 'main') => {
    const log = join(dir, 'calls.log');
    rmSync(log, { force: true });
    const env = {
      ...process.env,
      ...isolated,
      CHECK_BASE: base,
      STUB_LOG: log,
      PATH: `${bin}:${process.env.PATH ?? ''}`,
    };
    const result = spawnSync(process.execPath, [testLocal], { cwd: work, env, encoding: 'utf8' });
    const calls = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [];

    return { status: result.status, output: result.stdout + result.stderr, calls };
  };

  return { git, write, run };
}

test('test:local skips Vitest and the Node tests for docs and ignored output', (t) => {
  const { write, run } = repository(t);
  write('docs/a.md', '# Changed\n');
  write('coverage/index.js');
  const { status, output, calls } = run();
  assert.equal(status, 0);
  assert.match(output, /Vitest skipped/);
  assert.match(output, /Node tests skipped/);
  assert.deepEqual(calls, []);
});

test('test:local passes committed, staged, unstaged and untracked src files to vitest related', (t) => {
  const { git, write, run } = repository(t);
  write('src/b.ts');
  git('add', 'src/b.ts');
  git('commit', '--quiet', '--no-verify', '-m', 'add b');
  write('src/a.ts', 'export const a = 2;\n');
  write('src/c.ts');
  git('add', 'src/c.ts');
  write('src/new file.ts');
  const { status, calls } = run();
  assert.equal(status, 0);
  assert.deepEqual(calls, [
    'vitest related --run src/a.ts src/b.ts src/c.ts src/new file.ts',
    'bun test tests/quality/suppression.test.ts',
  ]);
});

test('test:local runs only the selected Node tests, each in its own test:node step', (t) => {
  const { git, write, run } = repository(t);
  write('scripts/build.mjs');
  git('add', 'scripts/build.mjs');
  write('scripts/generate-component.mjs');
  const { status, output, calls } = run();
  assert.equal(status, 0, output);
  assert.match(output, /Vitest skipped/);
  assert.match(output, /Node tests run 3 files/);
  assert.deepEqual(calls.toSorted(), [
    'bun test scripts/build.test.mjs',
    'bun test tests/quality/integration/component-generation.test.ts',
    'bun test tests/quality/suppression.test.ts',
  ]);
  assert.equal(calls.at(-1), 'bun test tests/quality/integration/component-generation.test.ts');
});

test('test:local always runs a new Node test that has no map entry', (t) => {
  const { write, run } = repository(t);
  write('tests/quality/new-rule.test.ts', nodeTest('tests/quality/new-rule.test.ts'));
  const { status, output, calls } = run();
  assert.equal(status, 0, output);
  assert.match(output, /always run tests\/quality\/new-rule\.test\.ts/);
  assert.deepEqual(calls.toSorted(), [
    'bun test tests/quality/new-rule.test.ts',
    'bun test tests/quality/suppression.test.ts',
  ]);
});

for (const [change, before] of [
  ['removes a global declaration', 'export {};\ndeclare global { interface Window { probe: string } }\n'],
  ['turns a script into a module', 'const probe = 1;\n'],
]) {
  test(`test:local runs the typed fixture tests when an edit ${change}`, (t) => {
    const { git, write, run } = repository(t);
    write('src/global.ts', before);
    git('add', 'src/global.ts');
    git('commit', '--quiet', '--no-verify', '-m', 'global', '--', 'src/global.ts');
    git('branch', '--quiet', '-f', 'main');
    write('src/global.ts', 'export const probe = 1;\n');
    const { status, output, calls } = run();
    assert.equal(status, 0, output);
    assert.deepEqual(calls.toSorted(), [
      'bun test tests/quality/integration/component-generation.test.ts',
      'bun test tests/quality/suppression.test.ts',
      'vitest related --run src/global.ts',
    ]);
  });
}

test('test:local selects against the merge base with CHECK_BASE, such as a feature branch', (t) => {
  const { git, write, run } = repository(t);
  git('switch', '--quiet', '-c', 'feature', 'main');
  write('scripts/build.mjs');
  git('add', 'scripts/build.mjs');
  git('commit', '--quiet', '--no-verify', '-m', 'feature tooling');
  git('switch', '--quiet', '-c', 'stacked');
  write('docs/a.md', '# Stacked\n');
  git('commit', '--quiet', '--no-verify', '-am', 'stacked docs');
  assert.deepEqual(run('feature').calls, []);
  assert.deepEqual(run('main').calls.toSorted(), [
    'bun test scripts/build.test.mjs',
    'bun test tests/quality/suppression.test.ts',
  ]);
});

test('test:local runs every test after a rename, a deletion or a new top-level file', (t) => {
  const { git, write, run } = repository(t);
  git('mv', 'src/old.ts', 'src/renamed.ts');
  git('commit', '--quiet', '--no-verify', '-m', 'rename');
  assert.match(run().output, /Vitest runs every test: src\/old\.ts was deleted/);
  assert.match(run().output, /Node tests run every file: src\/old\.ts was deleted/);
  git('reset', '--quiet', '--hard', 'main');

  git('rm', '--quiet', 'src/old.ts');
  assert.deepEqual(run().calls, ['vitest run', 'bun run test:node']);

  git('reset', '--quiet', '--hard', 'main');
  write('release.config.mjs');
  assert.deepEqual(run().calls, ['vitest run', 'bun run test:node']);
});

test('test:local fails instead of skipping when the base ref does not exist', (t) => {
  const { run } = repository(t);
  const { status, output, calls } = run('origin/missing');
  assert.notEqual(status, 0);
  assert.match(output, /cannot select tests against origin\/missing/);
  assert.deepEqual(calls, []);
});
