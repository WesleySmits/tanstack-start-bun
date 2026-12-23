import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

import { assertAuthHttp } from './auth-smoke.mjs';
import { availablePort, keepsSilentConnection, rendersHome } from './smoke-http.mjs';

const port = process.env.SMOKE_URL ? undefined : await availablePort();
const url = process.env.SMOKE_URL ?? `http://127.0.0.1:${port}/`;
const server = port
  ? spawn(process.execPath, ['.output/server/index.mjs'], {
      env: {
        ...process.env,
        HOST: '127.0.0.1',
        PORT: String(port),
        CLERK_PUBLISHABLE_KEY: '',
        VITE_CLERK_PUBLISHABLE_KEY: '',
        CLERK_SECRET_KEY: '',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  : undefined;
let output = '';
let startupError;

const handleOutput = (chunk) => {
  output += chunk.toString();
};

const handleStartupError = (error) => {
  startupError = error;
};

server?.stdout.on('data', handleOutput);
server?.stderr.on('data', handleOutput);
server?.on('error', handleStartupError);

try {
  const deadline = Date.now() + 30_000;
  let ready = false;

  while (Date.now() < deadline) {
    if (startupError || (server && server.exitCode !== null)) {
      break;
    }

    if (await rendersHome(url)) {
      ready = true;
      break;
    }

    await delay(250);
  }

  if (!ready) {
    throw new Error(`Production HTTP smoke failed or timed out: ${url}\n${output}`, { cause: startupError });
  }

  const silentConnection = server && keepsSilentConnection(url);
  const missing = await fetch(new URL('/__smoke_missing_page__', url), { signal: AbortSignal.timeout(5_000) });
  const missingBody = await missing.text();
  if (missing.status !== 404 || !missingBody.includes('Page not found') || missingBody.includes('Try again')) {
    throw new Error('Production 404 fallback failed.');
  }

  console.log('Unknown URL returned the generic 404 page without retry.');
  if (server) {
    await assertAuthHttp(new URL(url).origin);
    console.log('Protected auth RPC and CSRF checks passed without Clerk keys.');
    if (!(await silentConnection)) {
      throw new Error('The server closed a silent connection. Check the idle timeout plugin.');
    }

    console.log('A connection stayed open through 14 silent seconds.');
  }

  console.log('Production GET / returned an HTML page and a JavaScript asset.');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    await delay(500);
    if (server.exitCode === null) {
      server.kill('SIGKILL');
    }
  }
}
