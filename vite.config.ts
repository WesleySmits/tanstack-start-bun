import { sentryTanstackStart } from '@sentry/tanstackstart-react/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => {
  const upload =
    command === 'build' &&
    ['SENTRY_AUTH_TOKEN', 'SENTRY_ORG', 'SENTRY_PROJECT'].every((name) => process.env[name]?.trim());

  return {
    server: { port: 3000 },
    build: { sourcemap: upload ? 'hidden' : false },
    plugins: [
      tanstackStart(),
      nitro({ preset: 'bun', plugins: ['./src/config/idleTimeout.ts'] }),
      viteReact(),
      upload &&
        sentryTanstackStart({
          sourcemaps: { filesToDeleteAfterUpload: ['.output/**/*.map', 'dist/**/*.map'] },
          release: { ...(process.env.SENTRY_RELEASE && { name: process.env.SENTRY_RELEASE.trim() }) },
          autoInstrumentMiddleware: false,
          telemetry: false,
          errorHandler: () => {
            console.warn('Sentry sourcemap upload failed. Public maps will be removed.');
          },
        }),
    ],
  };
});
