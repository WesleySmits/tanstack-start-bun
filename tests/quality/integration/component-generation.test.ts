import { generateComponent } from '@wesley/quality/components';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import stylelint from 'stylelint';

const root = path.resolve(import.meta.dirname, '../../..');

void test('generated files pass type, lint, CSS layer and format checks, including reserved local names', async () => {
  const realComponents = path.join(root, 'src/components');
  const name = `ScaffoldProbe${randomUUID().replaceAll('-', '').slice(0, 8)}`;
  const created: string[] = [];
  try {
    for (const layer of ['atoms', 'pages']) {
      created.push(
        ...(await generateComponent({ componentsDir: realComponents, layer, name: `${name}${layer.charAt(0)}` })),
      );
    }

    for (const reservedName of ['Default', 'Meta', 'Story', 'StoryObj', 'ReactNode', `A${'b'.repeat(63)}`]) {
      created.push(...(await generateComponent({ componentsDir: realComponents, layer: 'atoms', name: reservedName })));
    }

    execFileSync(process.execPath, ['node_modules/typescript-7/bin/tsc', '--noEmit'], { cwd: root, stdio: 'pipe' });

    const tsxFiles = created.filter((file) => file.endsWith('.tsx'));
    execFileSync(process.execPath, ['lint', '--no-script', '--max-warnings=0', ...tsxFiles], {
      cwd: root,
      stdio: 'pipe',
    });
    const css = await stylelint.lint({ files: created.filter((file) => file.endsWith('.css')), cwd: root });
    assert.equal(css.errored, false, JSON.stringify(css.results.flatMap(({ warnings }) => warnings)));
    execFileSync(process.execPath, ['fmt', '--no-script', '--check', ...created], { cwd: root, stdio: 'pipe' });
  } finally {
    // One removal per folder: concurrent recursive removals of the same folder fail with EPERM on Bun.
    const folders = new Set(created.map((file) => path.dirname(file)));
    await Promise.all([...folders].map((folder) => rm(folder, { recursive: true, force: true })));
  }
});
