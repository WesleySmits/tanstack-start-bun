import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const buildScript = fileURLToPath(new URL('./build.mjs', import.meta.url));

for (const code of [0, 1]) {
  test(`removes public maps even when the build exits ${String(code)}`, async () => {
    const dir = await mkdtemp(join(tmpdir(), 'sentry-build-'));
    try {
      await mkdir(join(dir, 'bin'));
      await mkdir(join(dir, '.output/public/assets'), { recursive: true });
      await writeFile(join(dir, 'bin/vite'), `#!/bin/sh\nexit ${String(code)}\n`, { mode: 0o700 });
      for (const name of ['app.js', 'app.js.map', 'app.js.map.gz', 'app.js.map.br']) {
        await writeFile(join(dir, '.output/public/assets', name), 'fixture');
      }

      const result = spawnSync(process.execPath, [buildScript], {
        cwd: dir,
        env: { ...process.env, PATH: `${dir}/bin:${process.env.PATH}` },
        encoding: 'utf8',
      });
      assert.equal(result.status, code, result.stderr);
      assert.deepEqual(await readdir(join(dir, '.output/public/assets')), ['app.js']);
      assert.equal(await readFile(join(dir, '.output/public/assets/app.js'), 'utf8'), 'fixture');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
}
