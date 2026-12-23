import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const manifest: unknown = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../../package.json'), 'utf8'));
assert.ok(manifest && typeof manifest === 'object' && 'scripts' in manifest);
assert.ok(manifest.scripts && typeof manifest.scripts === 'object');
const scripts = new Map(
  Object.entries(manifest.scripts).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
);

function commands(name: string): string[] {
  const script = scripts.get(name);
  assert.ok(script !== undefined, name);

  return script.split('&&').flatMap((part) => {
    const step = part.trim();
    const nested = step.replace(/^bun run /, '');

    return nested !== step && scripts.has(nested) ? commands(nested) : [step];
  });
}

const tools = (name: string) => commands(name).map((command) => /^(?:bun (?:lint|fmt)|\S+)/.exec(command)?.[0]);

void test('check:local lints with bun lint and Stylelint, without the typed ESLint pass', () => {
  assert.ok(tools('check:local').includes('bun lint'));
  assert.ok(tools('check:local').includes('stylelint'));
  assert.ok(!tools('check:local').includes('eslint'));
});

void test('check:full and the lint commands use Bun lint once without a separate ESLint pass', () => {
  for (const name of ['check:full', 'lint', 'lint:js', 'lint:fix']) {
    assert.equal(tools(name).filter((tool) => tool === 'bun lint').length, 1, name);
    assert.ok(!tools(name).includes('eslint'), name);
  }
});

void test('check:full runs each command once', () => {
  const steps = commands('check:full');
  assert.deepEqual(steps, [...new Set(steps)]);
});
