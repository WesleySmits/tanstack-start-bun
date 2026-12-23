import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: '*.spec.ts',
  ...(process.env.CI ? {} : { workers: 2 }),
  use: {
    baseURL: 'http://127.0.0.1:6007',
    reducedMotion: 'reduce',
    ...devices['Desktop Chrome'],
  },
  webServer: [
    {
      command: 'bun run storybook:preview',
      url: 'http://127.0.0.1:6007',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command: 'bun run start',
      env: { HOST: '127.0.0.1', PORT: '3008' },
      url: 'http://127.0.0.1:3008',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
