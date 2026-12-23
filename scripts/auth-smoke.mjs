import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const directory = resolve('.output/server/_ssr');

export async function assertAuthHttp(origin) {
  const urls = await serverFunctionUrls();
  const cases = [
    ['getAuthClientConfig', { Origin: origin }, 200],
    ['getCurrentUser', { Origin: origin }, 503],
    ['getCurrentUser', { Referer: `${origin}/` }, 503],
    ['getCurrentUser', { 'Sec-Fetch-Site': 'same-origin' }, 503],
    ['getCurrentUser', { Origin: 'https://attacker.example' }, 403],
    ['getCurrentUser', { 'Sec-Fetch-Site': 'cross-site', Origin: origin }, 403],
    ['getCurrentUser', {}, 403],
    ['getAuthClientConfig', { Origin: 'https://attacker.example' }, 403],
  ];
  for (const [name, headers, status] of cases) {
    const response = await fetch(`${origin}${urls.get(name)}`, {
      headers: { 'x-tsr-serverFn': 'true', ...headers },
      signal: AbortSignal.timeout(5_000),
    });
    assert.equal(response.status, status, `${name} with ${JSON.stringify(headers)}`);
    assertBody(await response.text(), status);
  }
}

async function compiledFunctions(file) {
  const module = await import(pathToFileURL(resolve(directory, file)).href);

  return Object.values(module).filter((value) => value.serverFnMeta?.name);
}

async function serverFunctionUrls() {
  const files = (await readdir(directory)).filter((file) => file.startsWith('functions-') && file.endsWith('.mjs'));
  const functions = (await Promise.all(files.map(compiledFunctions))).flat();
  const urls = new Map(functions.map((value) => [value.serverFnMeta.name, value.url]));
  assert(urls.has('getAuthClientConfig'), 'Built public auth RPC endpoint must exist');
  assert(urls.has('getCurrentUser'), 'Built protected auth RPC endpoint must exist');

  return urls;
}

function assertBody(body, status) {
  if (status === 503) {
    assert(body.includes('SafeError'));
    assert(!body.includes('Authentication is not configured'));
  }

  if (status === 200) {
    assert(body.includes('publishableKey'));
  }

  assert(!body.includes('CLERK_SECRET_KEY') && !body.includes('sk_test_'));
}
