// @vitest-environment happy-dom
import type * as Sentry from '@sentry/tanstackstart-react';
import { createRootRoute, createRouter } from '@tanstack/react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({
  init: vi.fn<typeof Sentry.init>(),
  captureException: vi.fn(),
  isEnabled: vi.fn(() => true),
  tanstackRouterBrowserTracingIntegration: vi.fn(() => ({ name: 'Tracing' })),
}));
vi.mock('@sentry/tanstackstart-react', () => sdk);

const options = { dsn: 'https://public@sentry.example/1', environment: 'test' };
const router = createRouter({ routeTree: createRootRoute() });

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
});
afterEach(() => vi.restoreAllMocks());

describe('lazy browser SDK', () => {
  it('imports no SDK when the loader is unused', async () => {
    await import('./client');
    expect(sdk.init).not.toHaveBeenCalled();
  });

  it('starts once, buffers early errors and rejections, then removes temporary listeners', async () => {
    const { loadBrowserSentry } = await import('./client');
    const error = new Error('Early failure');
    const loading = loadBrowserSentry(options, router);
    expect(loadBrowserSentry(options, router)).toBe(loading);
    window.dispatchEvent(new ErrorEvent('error', { error }));
    window.dispatchEvent(Object.assign(new Event('unhandledrejection'), { reason: 'early rejection' }));
    await loading;
    expect(sdk.init).toHaveBeenCalledOnce();
    expect(sdk.captureException).toHaveBeenCalledTimes(2);
    expect(sdk.captureException).toHaveBeenCalledWith(error, { mechanism: { type: 'generic', handled: false } });
    window.dispatchEvent(new ErrorEvent('error', { error }));
    expect(sdk.captureException).toHaveBeenCalledTimes(2);
  });

  it('bounds the early error queue', async () => {
    const { loadBrowserSentry } = await import('./client');
    const loading = loadBrowserSentry(options, router);
    for (let index = 0; index < 25; index++) {
      window.dispatchEvent(new ErrorEvent('error', { message: 'early' }));
    }

    await loading;
    expect(sdk.captureException).toHaveBeenCalledTimes(20);
  });

  it('does not reject hydration and removes listeners after SDK startup fails', async () => {
    sdk.init.mockImplementationOnce(() => {
      throw new Error('Startup failed');
    });
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const remove = vi.spyOn(window, 'removeEventListener');
    const { loadBrowserSentry } = await import('./client');
    await expect(loadBrowserSentry(options, router)).resolves.toBeUndefined();
    expect(warning).toHaveBeenCalledOnce();
    expect(remove.mock.calls.map(([name]) => name)).toEqual(['error', 'unhandledrejection']);
  });

  it('adds tracing only when explicitly configured', async () => {
    const { start } = await import('./browser');
    start(options, router);
    expect(sdk.tanstackRouterBrowserTracingIntegration).not.toHaveBeenCalled();
    start({ ...options, tracesSampleRate: 0.1 }, router);
    const integrations = sdk.init.mock.calls[1]?.[0]?.integrations;
    expect(typeof integrations).toBe('function');
    if (typeof integrations !== 'function') {
      throw new Error('Expected integration factory');
    }

    expect(integrations([{ name: 'Dedupe' }])).toEqual([{ name: 'Tracing' }]);
  });
});
