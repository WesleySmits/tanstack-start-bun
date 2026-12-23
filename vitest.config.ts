import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    retry: 0,
    ...(process.env.CI ? {} : { maxWorkers: 2 }),
  },
});
