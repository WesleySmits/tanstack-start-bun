import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { availablePort, rendersHome } from './smoke-http.mjs';

const source = fileURLToPath(new URL('..', import.meta.url));
const flags = ['--text', 'mistral,openai', '--transcription', 'openai'];
const git = (cwd, ...args) =>
  execFileSync('git', ['-c', 'user.name=verify', '-c', 'user.email=verify@example.invalid', ...args], {
    cwd,
    encoding: 'utf8',
  });
const run = (cwd, command, ...args) => {
  console.log(`$ ${command} ${args.join(' ')}`);
  const output = execFileSync(command, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  process.stdout.write(output);

  return output;
};

const probeRoute = `import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { AiError } from '../ai/AiError';
import { extractStructured } from '../ai/text.server';
import { transcribe } from '../ai/transcription.server';

async function reason(call: () => Promise<unknown>): Promise<string> {
  try {
    await call();

    return 'resolved';
  } catch (error) {
    return error instanceof AiError ? error.reason : 'unexpected';
  }
}

export const Route = createFileRoute('/ai-probe')({
  server: {
    handlers: {
      GET: async () =>
        Response.json({
          text: await reason(() => extractStructured({ schema: z.object({ ok: z.boolean() }), input: 'probe', timeoutMs: 1_500 })),
          transcription: await reason(() => transcribe({ audio: 'AAAA', timeoutMs: 1_500 })),
        }),
    },
  },
});
`;

async function copyCheckout() {
  const copy = await mkdtemp(path.join(tmpdir(), 'verify-ai-setup-'));
  const files = git(source, 'ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean);
  await Promise.all(files.map((file) => cp(path.join(source, file), path.join(copy, file)).catch(() => undefined)));
  git(copy, 'init', '-q');
  run(copy, 'bun', 'install', '--frozen-lockfile');
  git(copy, 'add', '-A');
  git(copy, 'commit', '--no-verify', '-qm', 'chore: template');

  return copy;
}

function scaffold(copy) {
  run(copy, process.execPath, 'scripts/setup-ai.mjs', '--none');
  assert.equal(git(copy, 'status', '--porcelain'), '', '--none must not change the project');
  run(copy, process.execPath, 'scripts/setup-ai.mjs', ...flags);
  const changed = git(copy, 'status', '--porcelain', '--untracked-files=all');
  assert.equal(
    run(copy, process.execPath, 'scripts/setup-ai.mjs', ...flags)
      .trim()
      .split('\n')
      .at(-1),
    'Already set up. Nothing changed.',
  );
  assert.equal(git(copy, 'status', '--porcelain', '--untracked-files=all'), changed, 'a second run must not write');
  const paths = changed
    .trimEnd()
    .split('\n')
    .map((line) => line.slice(3));
  assert.deepEqual(paths.filter((file) => !file.startsWith('src/ai/')).sort(), [
    '.env.example',
    'bun.lock',
    'package.json',
  ]);
}

async function checkLockfile(copy) {
  const lockfile = await readFile(path.join(copy, 'bun.lock'), 'utf8');
  for (const name of ['@tanstack/ai@1.0.0', '@tanstack/ai-mistral@1.0.0', '@tanstack/ai-openai@1.0.0']) {
    assert.ok(lockfile.includes(`"${name}"`), `${name} is locked`);
  }

  assert.doesNotMatch(lockfile, /@tanstack\/ai-(react|client)/, 'server-only setup adds no client packages');
}

function check(copy) {
  run(copy, 'bun', 'run', 'typecheck');
  run(copy, 'bun', 'run', 'test:node');
  run(copy, 'bun', 'run', 'lint:oxlint');
  run(copy, 'bun', 'fmt', '--no-script', '--check', 'package.json', 'src/ai');
  run(copy, 'bun', 'run', 'fallow');
  run(copy, 'bun', '--bun', 'x', '--no-install', 'vitest', 'run', 'src/ai');
}

async function receiver() {
  const state = { hits: 0, mode: 'fail' };
  const server = createServer((request, response) => {
    state.hits += 1;
    if (state.mode === 'fail') {
      response.writeHead(500, { 'content-type': 'application/json' }).end('{"error":{"message":"verify"}}');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  return { state, server, url: `http://127.0.0.1:${server.address().port}/v1` };
}

async function probe(copy, env) {
  const port = await availablePort();
  const clean = Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !/^(AI_|OPENAI_|MISTRAL_)/.test(name)),
  );
  const server = spawn(process.execPath, ['.output/server/index.mjs'], {
    cwd: copy,
    env: { ...clean, ...env, HOST: '127.0.0.1', PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  const handleLog = (chunk) => {
    log += chunk;
  };

  server.stdout.on('data', handleLog);
  server.stderr.on('data', handleLog);
  try {
    const origin = `http://127.0.0.1:${port}`;
    for (let attempt = 0; attempt < 120 && !(await rendersHome(`${origin}/`)); attempt += 1) {
      await delay(250);
    }

    assert.ok(await rendersHome(`${origin}/`), `public home renders\n${log}`);
    const response = await fetch(`${origin}/ai-probe`, { signal: AbortSignal.timeout(15_000) });

    return { result: await response.json(), log };
  } finally {
    server.kill('SIGTERM');
  }
}

async function exercise(copy) {
  const endpoint = await receiver();
  const openai = {
    AI_TEXT_PROVIDER: 'openai',
    AI_TEXT_MODEL: 'gpt-5-mini',
    AI_TRANSCRIPTION_PROVIDER: 'openai',
    AI_TRANSCRIPTION_MODEL: 'gpt-4o-mini-transcribe',
    OPENAI_API_KEY: 'sk-verify-not-a-key',
    OPENAI_BASE_URL: endpoint.url,
  };
  try {
    const none = await probe(copy, {});
    assert.deepEqual(none.result, { text: 'disabled', transcription: 'disabled' });

    const invalid = await probe(copy, {
      AI_TEXT_PROVIDER: 'mistral',
      AI_TEXT_MODEL: 'mistral-small-latest',
      AI_TRANSCRIPTION_PROVIDER: 'mistral',
    });
    assert.deepEqual(invalid.result, { text: 'invalid-config', transcription: 'invalid-config' });
    assert.match(invalid.log, /AI_TEXT is off: MISTRAL_API_KEY is required\./);
    assert.match(invalid.log, /AI_TRANSCRIPTION is off: AI_TRANSCRIPTION_PROVIDER must be one of: openai\./);
    assert.equal(endpoint.state.hits, 0, 'disabled and invalid configuration make no request');

    assert.deepEqual((await probe(copy, openai)).result, { text: 'request-failed', transcription: 'request-failed' });
    assert.equal(endpoint.state.hits, 2, 'each failed call made exactly one request: no hidden retries');

    endpoint.state.mode = 'hang';
    assert.deepEqual((await probe(copy, openai)).result, { text: 'timeout', transcription: 'timeout' });
    assert.equal(endpoint.state.hits, 4, 'each call stopped at its deadline after one request');
  } finally {
    endpoint.server.closeAllConnections();
    endpoint.server.close();
  }
}

async function aiFree() {
  const manifest = await readFile(path.join(source, 'package.json'), 'utf8');
  if (!manifest.includes('"@tanstack/ai"')) {
    return true;
  }

  console.log('Skipped: this project already depends on @tanstack/ai. Its own checks cover the AI code.');

  return false;
}

async function verify(copy) {
  const lockfile = await readFile(path.join(copy, 'bun.lock'), 'utf8');
  assert.doesNotMatch(lockfile, /@tanstack\/ai/, 'the checkout ships no TanStack AI packages');
  scaffold(copy);
  await checkLockfile(copy);
  check(copy);
  await writeFile(path.join(copy, 'src/routes/ai-probe.ts'), probeRoute);
  run(copy, 'bun', 'run', 'build');
  await exercise(copy);
  console.log('AI setup verified: none, scaffold, repeat, checks, build and runtime refusals.');
}

const copy = (await aiFree()) ? await copyCheckout() : undefined;
try {
  if (copy) {
    await verify(copy);
  }
} finally {
  if (copy) {
    await rm(copy, { recursive: true, force: true });
  }
}
