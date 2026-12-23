import { close, flush, getClient, sentryGlobalFunctionMiddleware } from '@sentry/tanstackstart-react';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  notFound,
  redirect,
} from '@tanstack/react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { initSentry } from '../observability/sentry';
import { errorSerialization } from './errorSerialization';
import { protectServerRouteErrors, safeErrorMiddleware, safeServerFailure } from './serverErrors';
import { ServerFailure } from './ServerFailure';

afterEach(async () => {
  await close();
  vi.restoreAllMocks();
});

function transport() {
  initSentry({ dsn: 'https://public@sentry.example/1', environment: 'test' });
  const value = getClient()?.getTransport();
  if (!value) {
    throw new Error('Expected transport');
  }

  return vi.spyOn(value, 'send').mockResolvedValue({ statusCode: 200 });
}

function events(send: ReturnType<typeof transport>) {
  return send.mock.calls.flatMap(([envelope]) =>
    envelope[1].filter(([header]) => header.type === 'event').map(([, payload]) => payload),
  );
}

async function failedLoader(error: unknown) {
  const root = createRootRoute();
  const route = createRoute({
    getParentRoute: () => root,
    path: '/',
    loader: () => {
      throw error;
    },
  });
  const router = createRouter({
    routeTree: root.addChildren([route]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
    isServer: true,
  });
  protectServerRouteErrors(router);
  await router.load();

  return router.stores.matches.get().find((match) => match.status === 'error')?.error;
}

describe('server error transport', () => {
  it.each([new Error('private-message', { cause: 'private-cause' }), 'private-string', { token: 'private-object' }])(
    'sanitizes a caught SSR loader failure without Sentry',
    async (error) => {
      const safe = await failedLoader(error);
      expect(safe).toBeInstanceOf(ServerFailure);
      if (!(safe instanceof Error)) {
        throw new Error('Expected safe error');
      }

      const serialized = errorSerialization.toSerializable(safe);
      expect(serialized.reference).toBeUndefined();
      expect(JSON.stringify(serialized)).not.toContain('private');
      expect(errorSerialization.fromSerializable(serialized).message).toBe('The request could not be completed.');
    },
  );

  it('preserves router not-found and redirect control flow', async () => {
    for (const error of [notFound(), redirect({ href: '/next' })]) {
      expect(await failedLoader(error)).toBeUndefined();
    }
  });

  it('reports a loader once and transports its real event reference', async () => {
    const send = transport();
    const error = new Error('original-server-failure');
    const safe = await failedLoader(error);
    expect(safeServerFailure(error)).toBe(safe);
    if (!(safe instanceof Error)) {
      throw new Error('Expected safe error');
    }

    const serialized = errorSerialization.toSerializable(safe);
    await flush();
    const delivered = events(send);
    expect(delivered).toHaveLength(1);
    expect(delivered[0]).toMatchObject({ event_id: serialized.reference });
    expect(JSON.stringify(serialized)).not.toContain('original-server-failure');
  });
});

describe('server function reporting', () => {
  it('retains separate events for fresh identical failures on retry', async () => {
    const send = transport();
    const first = new Error('same retry failure');
    const second = new Error('same retry failure');
    const stack = first.stack;
    if (!stack) {
      throw new Error('Expected exception stack');
    }

    second.stack = stack;
    const references = [safeServerFailure(first).reference, safeServerFailure(second).reference];
    safeServerFailure(first);
    await flush();
    expect(events(send)).toHaveLength(2);
    expect(references[0]).not.toBe(references[1]);
    for (const reference of references) {
      expect(events(send)).toContainEqual(expect.objectContaining({ event_id: reference }));
    }
  });

  it('retains the first reference through Sentry middleware and serialization', async () => {
    const send = transport();
    const error = new Error('original-function-failure');
    const inner = safeErrorMiddleware.options.server;
    const outer = sentryGlobalFunctionMiddleware.options.server;
    if (!inner || !outer) {
      throw new Error('Expected middleware');
    }

    const result: unknown = outer({
      next: () =>
        inner({
          next: () => Promise.reject(error),
          data: undefined,
          context: undefined,
          method: 'GET',
          serverFnMeta: { id: 'failure-test', name: 'failure', filename: 'test' },
          signal: new AbortController().signal,
        }),
    });
    await expect(result).rejects.toBe(error);
    const serialized = errorSerialization.toSerializable(error);
    await flush();
    expect(events(send)).toHaveLength(1);
    expect(events(send)[0]).toMatchObject({ event_id: serialized.reference });
    expect(JSON.stringify(serialized)).not.toContain('original-function-failure');
  });
});
