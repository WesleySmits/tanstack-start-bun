import {
  captureException,
  close,
  flush,
  getClient,
  sentryGlobalFunctionMiddleware,
  sentryGlobalRequestMiddleware,
  withIsolationScope,
} from '@sentry/tanstackstart-react';
import { notFound, redirect } from '@tanstack/react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AuthError } from '../auth/AuthError';
import { initSentry } from './sentry';

afterEach(async () => {
  await close();
  vi.restoreAllMocks();
});

function localTransport() {
  initSentry({ dsn: 'https://public@sentry.example/1', environment: 'test', release: 'commit' });
  const transport = getClient()?.getTransport();
  if (!transport) {
    throw new Error('Expected transport');
  }

  return vi.spyOn(transport, 'send').mockResolvedValue({ statusCode: 200 });
}

function deliveredErrors(send: ReturnType<typeof localTransport>) {
  const events: unknown[] = [];
  for (const [envelope] of send.mock.calls) {
    for (const [header, payload] of envelope[1]) {
      if (header.type === 'event') {
        events.push(payload);
      }
    }
  }

  return events;
}

describe('real SDK event pipeline', () => {
  it('omits automatic request credentials, query parameters and IP from delivered errors', async () => {
    const send = localTransport();
    const secret = crypto.randomUUID();
    const ip = ['192', '0', '2', '99'].join('.');
    withIsolationScope((scope) => {
      scope.setSDKProcessingMetadata({
        normalizedRequest: {
          url: `https://app.example/path?token=${secret}`,
          method: 'POST',
          headers: { authorization: secret, cookie: `session=${secret}` },
          cookies: { session: secret },
        },
        ipAddress: ip,
      });
      captureException(new Error('Unexpected failure'));
    });
    await flush();
    const events = deliveredErrors(send);
    expect(events).toHaveLength(1);
    const payload = JSON.stringify(events);
    expect(payload).toContain('Unexpected failure');
    expect(payload).toContain('https://app.example/path');
    for (const value of [secret, ip]) {
      expect(payload).not.toContain(value);
    }

    expect(payload).toContain('commit');
  });

  it('drops expected control flow while retaining provider faults', async () => {
    const send = localTransport();
    captureException(redirect({ to: '/' }));
    captureException(notFound());
    captureException({ name: 'AuthError', code: 'unauthenticated' });
    captureException({ name: 'AuthError', code: 'forbidden' });
    captureException(new AuthError('unauthenticated'));
    captureException(new AuthError('not-configured'));
    captureException(new Error('Provider unavailable'));
    await flush();
    expect(deliveredErrors(send)).toHaveLength(2);
    expect(JSON.stringify(deliveredErrors(send))).toContain('Provider unavailable');
    expect(JSON.stringify(deliveredErrors(send))).toContain('Authentication is not configured');
  });

  it('captures a server function failure once through both middleware layers and rethrows it', async () => {
    const send = localTransport();
    const failure = new Error('Server function failed');
    const requestHandler = sentryGlobalRequestMiddleware.options.server;
    const functionHandler = sentryGlobalFunctionMiddleware.options.server;
    if (!requestHandler || !functionHandler) {
      throw new Error('Expected server middleware');
    }

    const result: unknown = requestHandler({
      next: () => {
        const inner: unknown = functionHandler({ next: () => Promise.reject(failure) });

        return inner;
      },
    });
    await expect(result).rejects.toBe(failure);
    await flush();
    expect(deliveredErrors(send)).toHaveLength(1);
    expect(JSON.stringify(deliveredErrors(send))).toContain('Server function failed');
  });
});
