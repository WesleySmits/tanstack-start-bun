import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { TestContext } from 'node:test';

const root = path.resolve(import.meta.dirname, '../..');
const lefthook = path.join(root, 'node_modules/lefthook/bin/index.js');

const bunShim = `#!${process.execPath}
import { spawnSync } from 'node:child_process';
import { appendFileSync, openSync, readFileSync } from 'node:fs';
const args = process.argv.slice(2);
if (args.slice(0, 4).join(' ') === '--bun x --no-install commitlint') {
  const bin = process.env.QUALITY_ROOT + '/node_modules/.bin/commitlint';
  const output = process.env.BUN_LOG + '.commitlint';
  const file = openSync(output, 'w');
  const result = spawnSync(process.execPath, [bin, ...args.slice(4)], { cwd: process.env.QUALITY_ROOT, stdio: ['inherit', file, file] });
  process.stdout.write(readFileSync(output));
  process.exitCode = result.status ?? 1;
} else {
  appendFileSync(process.env.BUN_LOG, JSON.stringify(args) + '\\n');
}
`;

function scratchRepo(t: TestContext, files: Record<string, string>): string {
  const directory = mkdtempSync(path.join(tmpdir(), 'hook-oxlint-'));
  t.after(() => {
    rmSync(directory, { recursive: true, force: true });
  });
  for (const name of ['node_modules', 'package.json', 'oxlint.config.ts', 'tsconfig.json']) {
    symlinkSync(path.join(root, name), path.join(directory, name));
  }

  for (const [relative, content] of Object.entries(files)) {
    const target = path.join(directory, relative);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  }

  return directory;
}

function fixture(t: TestContext) {
  const directory = mkdtempSync(path.join(tmpdir(), 'hook fixture '));
  t.after(() => {
    rmSync(directory, { recursive: true, force: true });
  });
  mkdirSync(path.join(directory, 'bin'));
  writeFileSync(path.join(directory, 'bin/bun'), bunShim);
  chmodSync(path.join(directory, 'bin/bun'), 0o755);
  copyFileSync(path.join(root, 'lefthook.yml'), path.join(directory, 'lefthook.yml'));
  const env = {
    HOME: directory,
    PATH: [path.join(directory, 'bin'), path.dirname(process.execPath), '/usr/bin', '/bin'].join(path.delimiter),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: devNull,
    BUN_LOG: path.join(directory, 'bun.log'),
    QUALITY_ROOT: root,
  };
  const run = (command: string, args: string[]) => spawnSync(command, args, { cwd: directory, env, encoding: 'utf8' });
  assert.equal(run('git', ['init', '--quiet']).status, 0);

  return { directory, run, env };
}

function runHook({ run }: ReturnType<typeof fixture>, hook: string, args: string[]) {
  return run(process.execPath, [lefthook, 'run', hook, ...args, '--no-auto-install', '--no-tty', '--colors', 'off']);
}

function commitMessage({ directory }: ReturnType<typeof fixture>, message: string) {
  const file = path.join(directory, 'git dir', 'COMMIT_EDITMSG');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${message}\n`);

  return file;
}

void test('commit-msg passes a message path containing spaces to Commitlint as one argument', (t) => {
  const repository = fixture(t);
  const valid = runHook(repository, 'commit-msg', [commitMessage(repository, 'feat: add hook coverage')]);
  assert.equal(valid.status, 0, valid.stdout + valid.stderr);

  const invalid = runHook(repository, 'commit-msg', [commitMessage(repository, 'Add hook coverage')]);
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stdout + invalid.stderr, /subject may not be empty|type may not be empty/);
  assert.doesNotMatch(invalid.stdout + invalid.stderr, /Unknown argument/);
});

void test('an unquoted message path is split, which the quoted command prevents', (t) => {
  const repository = fixture(t);
  const config = path.join(repository.directory, 'lefthook.yml');
  writeFileSync(config, readFileSync(config, 'utf8').replace('"{1}"', '{1}'));
  const result = runHook(repository, 'commit-msg', [commitMessage(repository, 'feat: add hook coverage')]);
  assert.notEqual(result.status, 0);
  assert.match(result.stdout + result.stderr, /Unknown argument/);
});

void test('pre-commit runs every gate once and sends staged JS and TS modules to bun lint and bun fmt', (t) => {
  const repository = fixture(t);
  const modules = ['a.js', 'b.mjs', 'c.cjs', 'd.jsx', 'e.ts', 'f.mts', 'g.cts', 'h.tsx'].map((name) => `src/${name}`);
  const staged = [...modules, 'scripts/with space.mjs', 'styles.css', 'notes.txt'];
  for (const name of staged) {
    mkdirSync(path.join(repository.directory, path.dirname(name)), { recursive: true });
    writeFileSync(path.join(repository.directory, name), 'export {};\n');
  }

  assert.equal(repository.run('git', ['add', '--', ...staged]).status, 0);

  const result = runHook(repository, 'pre-commit', []);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  const calls = readFileSync(repository.env.BUN_LOG, 'utf8')
    .trim()
    .split('\n')
    .map((line) => {
      const call: unknown = JSON.parse(line);
      assert.ok(Array.isArray(call) && call.every((value: unknown) => typeof value === 'string'));

      return call.filter((value): value is string => typeof value === 'string');
    });
  const words = (call: string[]) => call.slice(call[0] === '--bun' ? 3 : Number(call[0] === 'run'));
  const command = (call: string[]) => words(call)[0];
  assert.deepEqual(calls.map(command), ['generate-routes', 'lint', 'stylelint', 'fmt', 'fallow', 'check:stories']);
  const filesFor = (tool: string) =>
    words(calls.find((call) => command(call) === tool) ?? [])
      .slice(1)
      .filter((arg) => !arg.startsWith('-'));
  const lintable = [...modules, 'scripts/with space.mjs'];
  assert.deepEqual(filesFor('lint').toSorted(), lintable.toSorted());
  assert.deepEqual(filesFor('stylelint'), ['styles.css']);
  assert.deepEqual(filesFor('fmt').toSorted(), [...lintable, 'styles.css'].toSorted());
});

function hookJobs({ run }: ReturnType<typeof fixture>) {
  const dump = run(process.execPath, [lefthook, 'dump', '--format', 'json']);
  assert.equal(dump.status, 0, dump.stderr);
  const hooks: unknown = JSON.parse(dump.stdout);
  assert.ok(hooks && typeof hooks === 'object');

  return Object.values(hooks).flatMap((hook: unknown) => {
    assert.ok(hook && typeof hook === 'object' && 'jobs' in hook && Array.isArray(hook.jobs));

    return hook.jobs.map((job: unknown) => {
      assert.ok(job && typeof job === 'object' && 'name' in job && typeof job.name === 'string');
      assert.ok('run' in job && typeof job.run === 'string');

      return { name: job.name, run: job.run, stage_fixed: 'stage_fixed' in job ? job.stage_fixed : undefined };
    });
  });
}

void test('hooks only check files and never stage fixes', (t) => {
  const jobs = hookJobs(fixture(t));
  assert.ok(jobs.length > 0);
  for (const job of jobs) {
    assert.equal(job.stage_fixed, undefined, job.name);
    assert.doesNotMatch(job.run, /--fix|--write|git add/, job.name);
  }
});

function runStagedLint(t: TestContext, directory: string, staged: string[]) {
  const job = hookJobs(fixture(t)).find(({ name }) => name === 'oxlint');
  assert.ok(job);
  const [bun, ...args] = job.run.split(' ');
  assert.equal(bun, 'bun');
  const files = args.flatMap((arg) => (arg === '{staged_files}' ? staged : [arg]));
  const result = spawnSync(process.execPath, files, {
    cwd: directory,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
}

void test('the staged Oxlint job passes when every staged module is one lint ignores', (t) => {
  const generated = { 'src/paraglide/messages.js': 'var unused = 1;\n', 'src/routeTree.gen.ts': 'var tree = 1;\n' };
  runStagedLint(t, scratchRepo(t, generated), Object.keys(generated));
});

void test('the staged Oxlint job passes on the root Oxlint config', (t) => {
  runStagedLint(t, root, ['oxlint.config.ts']);
});
