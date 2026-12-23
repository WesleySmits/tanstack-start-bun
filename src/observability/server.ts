import { getClient } from '@sentry/tanstackstart-react';
import { createServerOnlyFn } from '@tanstack/react-start';

import { readSentryConfig } from './config';
import { initSentry } from './sentry';

let config: ReturnType<typeof readSentryConfig> | undefined;
let initialized = false;

const getConfig = createServerOnlyFn(() => {
  if (!config) {
    config = readSentryConfig(process.env);
    if (config.status === 'invalid') {
      console.warn(`Sentry is off: ${config.problems.join('; ')}.`);
    }
  }

  return config;
});

export const initSentryServer = createServerOnlyFn(() => {
  const current = getConfig();
  if (current.status !== 'configured') {
    return false;
  }

  if (!initialized) {
    initSentry(current.options);
    initialized = true;
  }

  return true;
});

export const getSentryClientOptions = createServerOnlyFn(() => {
  const current = getConfig();
  if (current.status !== 'configured') {
    return null;
  }

  const release = getClient()?.getOptions().release;

  return { ...current.options, ...(release && { release }) };
});
