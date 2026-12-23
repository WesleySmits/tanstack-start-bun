import type * as Sentry from '@sentry/tanstackstart-react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sdk = vi.hoisted(() => ({ init: vi.fn<typeof Sentry.init>(), getClient: vi.fn() }));
vi.mock('@sentry/tanstackstart-react', () => sdk);
vi.mock('@tanstack/react-start', () => ({ createServerOnlyFn: <T>(fn: T) => fn }));

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.stubEnv('SENTRY_DSN', '');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('server runtime registration', () => {
  it('stays off without a DSN and exposes no client configuration', async () => {
    const server = await import('./server');
    expect(server.initSentryServer()).toBe(false);
    expect(server.getSentryClientOptions()).toBeNull();
    expect(sdk.init).not.toHaveBeenCalled();
  });

  it('warns once without values and stays off for malformed configuration', async () => {
    vi.stubEnv('SENTRY_DSN', 'private-invalid-value');
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const server = await import('./server');
    expect(server.initSentryServer()).toBe(false);
    expect(server.initSentryServer()).toBe(false);
    expect(warning).toHaveBeenCalledOnce();
    expect(JSON.stringify(warning.mock.calls)).not.toContain('private-invalid-value');
  });

  it('initializes once and dehydrates the same effective runtime config and SDK release', async () => {
    vi.stubEnv('SENTRY_DSN', 'https://public@sentry.example/1');
    vi.stubEnv('SENTRY_ENVIRONMENT', 'staging');
    vi.stubEnv('SENTRY_RELEASE', '');
    vi.stubEnv('SENTRY_AUTH_TOKEN', 'never-public');
    sdk.getClient.mockReturnValue({ getOptions: () => ({ release: 'host-commit' }) });
    const server = await import('./server');
    expect(server.initSentryServer()).toBe(true);
    vi.stubEnv('SENTRY_ENVIRONMENT', 'changed-after-init');
    server.initSentryServer();
    expect(sdk.init).toHaveBeenCalledOnce();
    expect(server.getSentryClientOptions()).toEqual({
      dsn: 'https://public@sentry.example/1',
      environment: 'staging',
      release: 'host-commit',
    });
  });
});
