import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { rendersHome } from './smoke-http.mjs';

const page = '<html><script type="module" src="/assets/app.js"></script></html>';
const smoke = fileURLToPath(new URL('./smoke.mjs', import.meta.url));

async function fixture(t, html = page, assetStatus = 200, assetType = 'text/javascript') {
  const requests = [];
  const server = createServer((request, response) => {
    requests.push(request.url);
    if (request.url === '/__smoke_missing_page__') {
      response.writeHead(404, { 'content-type': 'text/html' });
      response.end('<html><h1>Page not found</h1><a href="/">Go home</a></html>');

      return;
    }

    if (request.url === '/assets/app.js') {
      response.writeHead(assetStatus, { 'content-type': assetType });
      response.end('console.log("ready");');

      return;
    }

    response.writeHead(200, { 'content-type': 'text/html' });
    response.end(html);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));

  return { url: `http://127.0.0.1:${server.address().port}/`, requests };
}

test('external CLI checks HTTP without a local production build', async (t) => {
  const { url } = await fixture(t);
  const directory = await mkdtemp(join(tmpdir(), 'template-smoke-'));
  t.after(() => rm(directory, { recursive: true }));
  const child = spawn(process.execPath, [smoke], {
    cwd: directory,
    env: { ...process.env, SMOKE_URL: url },
    stdio: 'pipe',
  });
  const [code] = await once(child, 'exit');
  assert.equal(code, 0);
});

test('rejects invalid HTML, missing JavaScript and HTML asset fallbacks', async (t) => {
  for (const [html, status, type] of [
    ['<html>', 200, 'text/javascript'],
    ['<html></html>', 200, 'text/javascript'],
    [page, 404, 'text/javascript'],
    [page, 200, 'text/html'],
    ['<html><script src="https://example.com/app.js"></script></html>', 200, 'text/javascript'],
  ]) {
    const { url } = await fixture(t, html, status, type);
    assert.equal(await rendersHome(url), false);
  }
});

const fastClock = `data:text/javascript,${encodeURIComponent(
  [
    "import { writeSync } from 'node:fs';",
    'const realNow = Date.now;',
    'const start = realNow();',
    'Date.now = () => start + (realNow() - start) * 100;',
    "process.on('exit', () => writeSync(2, 'fast clock: ' + (Date.now() - start) + ' ms elapsed\\n'));",
  ].join('\n'),
)}`;

test('external CLI fails when HTTP never becomes ready', { timeout: 15_000 }, async (t) => {
  const { url, requests } = await fixture(t, '<html></html>');
  const child = spawn(process.execPath, ['--import', fastClock, smoke], {
    env: { ...process.env, SMOKE_URL: url },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });
  const [code] = await once(child, 'close');

  assert.equal(code, 1, stderr);
  assert.ok(stderr.includes(`Production HTTP smoke failed or timed out: ${url}`), stderr);
  const elapsed = Number(/fast clock: (\d+) ms elapsed/.exec(stderr)?.[1]);
  assert.ok(elapsed >= 30_000, stderr);
  assert.ok(requests.includes('/'), 'the CLI never requested the home page');
});
