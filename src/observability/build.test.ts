import type { sentryTanstackStart } from '@sentry/tanstackstart-react/vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import config from '../../vite.config';

const uploadPlugin = vi.hoisted(() => vi.fn<typeof sentryTanstackStart>(() => []));
vi.mock('@sentry/tanstackstart-react/vite', () => ({ sentryTanstackStart: uploadPlugin }));

beforeEach(() => {
  vi.clearAllMocks();
  for (const name of ['SENTRY_AUTH_TOKEN', 'SENTRY_ORG', 'SENTRY_PROJECT', 'SENTRY_RELEASE']) {
    vi.stubEnv(name, '');
  }
});
afterEach(() => vi.unstubAllEnvs());

describe('sourcemap upload configuration', () => {
  it('disables maps and upload for absent or partial credentials', () => {
    expect(config({ command: 'build', mode: 'production' }).build?.sourcemap).toBe(false);
    vi.stubEnv('SENTRY_AUTH_TOKEN', 'test-token');
    vi.stubEnv('SENTRY_ORG', 'test-org');
    vi.stubEnv('SENTRY_PROJECT', ' ');
    expect(config({ command: 'build', mode: 'production' }).build?.sourcemap).toBe(false);
    expect(uploadPlugin).not.toHaveBeenCalled();
  });

  it('uploads hidden maps only during credentialed builds using the explicit release', () => {
    vi.stubEnv('SENTRY_AUTH_TOKEN', 'test-token');
    vi.stubEnv('SENTRY_ORG', 'test-org');
    vi.stubEnv('SENTRY_PROJECT', 'test-project');
    vi.stubEnv('SENTRY_RELEASE', ' commit ');
    expect(config({ command: 'serve', mode: 'development' }).build?.sourcemap).toBe(false);
    expect(uploadPlugin).not.toHaveBeenCalled();
    expect(config({ command: 'build', mode: 'production' }).build?.sourcemap).toBe('hidden');
    expect(uploadPlugin).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        release: { name: 'commit' },
        sourcemaps: { filesToDeleteAfterUpload: ['.output/**/*.map', 'dist/**/*.map'] },
        autoInstrumentMiddleware: false,
        telemetry: false,
      }),
    );
  });
});
