import assert from 'node:assert/strict';
import { appendFile, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, test } from 'node:test';

import { describePlan, parseFlags, parseSelection } from './ai-cli.mjs';
import { applySetup, planSetup } from './ai-setup.mjs';

const temporary = [];

async function project() {
  const dir = await mkdtemp(path.join(tmpdir(), 'ai-setup-'));
  temporary.push(dir);
  const pkg = { name: 'fixture', private: true, dependencies: { react: '19.3.0', zod: '4.6.7' } };
  await writeFile(path.join(dir, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
  await writeFile(path.join(dir, '.env.example'), '# Optional.\nCLERK_SECRET_KEY=\n');

  return dir;
}

async function snapshot(dir) {
  const files = await readdir(dir, { recursive: true, withFileTypes: true });
  const entries = files
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
    .sort();

  return Object.fromEntries(
    await Promise.all(entries.map(async (file) => [file, await readFile(path.join(dir, file), 'utf8')])),
  );
}

async function setup(dir, lists) {
  const plan = await planSetup(dir, parseSelection(lists));
  await applySetup(dir, plan);

  return plan;
}

const count = (text, line) => text.split('\n').filter((entry) => entry === line).length;

afterEach(async () => {
  await Promise.all(temporary.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

void test('choosing no capability plans nothing and writes nothing', async () => {
  const dir = await project();
  const before = await snapshot(dir);
  const plan = await planSetup(dir, parseSelection({}));

  assert.deepEqual(describePlan(plan), ['No AI capability selected. Nothing changed.']);
  assert.deepEqual(plan.changes, []);
  assert.deepEqual(await snapshot(dir), before);
});

void test('adds only the selected capability, exact pins and empty placeholders', async () => {
  const dir = await project();
  await setup(dir, { text: 'mistral' });
  const files = await snapshot(dir);
  const pkg = JSON.parse(files['package.json']);

  assert.deepEqual(
    Object.keys(files).filter((file) => file.startsWith('src/ai/')),
    [
      'src/ai/AiError.ts',
      'src/ai/config.test.ts',
      'src/ai/config.ts',
      'src/ai/deadline.test.ts',
      'src/ai/deadline.ts',
      'src/ai/text-providers.ts',
      'src/ai/text.server.ts',
      'src/ai/text.test.ts',
    ],
  );
  assert.match(files['src/ai/text-providers.ts'], /createMistralText/);
  assert.doesNotMatch(files['src/ai/text-providers.ts'], /openai/i);
  assert.equal(pkg.dependencies['@tanstack/ai'], '1.0.0');
  assert.equal(pkg.dependencies['@tanstack/ai-mistral'], '1.0.0');
  assert.deepEqual(Object.keys(pkg.dependencies).filter((name) => name.startsWith('@tanstack/ai')).length, 2);
  assert.match(files['.env.example'], /\nAI_TEXT_PROVIDER=\nAI_TEXT_MODEL=\n[\s\S]*\nMISTRAL_API_KEY=\n$/);
  assert.doesNotMatch(files['.env.example'], /TRANSCRIPTION|OPENAI/);
});

void test('a repeated run changes nothing and a later run adds without duplicates', async () => {
  const dir = await project();
  await setup(dir, { text: 'openai' });
  const first = await snapshot(dir);
  const repeat = await planSetup(dir, parseSelection({ text: 'openai' }));

  assert.deepEqual(repeat.changes, []);
  assert.equal(describePlan(repeat).at(-1), 'Already set up. Nothing changed.');

  await setup(dir, { text: 'mistral', transcription: 'openai' });
  const later = await snapshot(dir);

  assert.equal(later['src/ai/config.ts'], first['src/ai/config.ts']);
  assert.match(later['src/ai/text-providers.ts'], /mistral:[\s\S]*openai:/);
  assert.ok(later['src/ai/transcription.server.ts']);
  for (const line of ['AI_TEXT_PROVIDER=', 'OPENAI_API_KEY=', 'MISTRAL_API_KEY=', 'AI_TRANSCRIPTION_MODEL=']) {
    assert.equal(count(later['.env.example'], line), 1, line);
  }

  assert.equal(count(later['package.json'], '    "@tanstack/ai-openai": "1.0.0",'), 1);
});

void test('an edited generated file is a conflict and nothing is written', async () => {
  const dir = await project();
  await setup(dir, { text: 'openai' });
  await appendFile(path.join(dir, 'src/ai/text-providers.ts'), '// project change\n');
  const before = await snapshot(dir);
  const plan = await planSetup(dir, parseSelection({ text: 'mistral', transcription: 'openai' }));

  assert.deepEqual(
    plan.files.flatMap(({ conflict }) => (conflict ? [conflict.split(' ')[0]] : [])),
    ['src/ai/text-providers.ts'],
  );
  await assert.rejects(applySetup(dir, plan), /conflicts/);
  assert.deepEqual(await snapshot(dir), before);
});

void test('a failed write restores the files it already changed', async () => {
  const dir = await project();
  const before = await snapshot(dir);
  const plan = {
    conflicts: [],
    changes: [
      { file: 'package.json', content: '{}\n' },
      { file: 'missing/directory/file.ts', content: '' },
    ],
  };

  await assert.rejects(applySetup(dir, plan), { code: 'ENOENT' });
  assert.deepEqual(await snapshot(dir), before);
});

void test('flags select providers without prompting and reject unsupported combinations', () => {
  assert.deepEqual(parseFlags(['--text', 'OpenAI, mistral', '--no-install'], false), {
    help: false,
    dryRun: false,
    install: false,
    selection: { text: ['mistral', 'openai'], transcription: [] },
  });
  assert.throws(() => parseFlags(['--transcription', 'mistral'], false), /no transcription support/);
  assert.throws(() => parseFlags(['--none', '--text', 'openai'], true), /cannot be combined/);
  assert.throws(() => parseFlags([], false), /No terminal/);
});
