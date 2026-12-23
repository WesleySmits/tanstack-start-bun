import { z } from 'zod';

import { readServerEnv } from '../config/server-env';

export interface SentryOptions {
  dsn: string;
  environment: string;
  release?: string;
  tracesSampleRate?: number;
}

type Env = Readonly<Record<string, string | undefined>>;
type SentryConfig =
  { status: 'missing' } | { status: 'invalid'; problems: string[] } | { status: 'configured'; options: SentryOptions };

export function readSentryConfig(env: Env): SentryConfig {
  const dsn = readEnv(env, 'SENTRY_DSN');
  if (!dsn) {
    return { status: 'missing' };
  }

  const config = readServerEnv(schema, {
    SENTRY_DSN: dsn,
    SENTRY_ENVIRONMENT:
      readEnv(env, 'SENTRY_ENVIRONMENT') ?? (env.NODE_ENV === 'development' ? 'development' : 'production'),
    SENTRY_RELEASE: readEnv(env, 'SENTRY_RELEASE'),
    SENTRY_TRACES_SAMPLE_RATE: readEnv(env, 'SENTRY_TRACES_SAMPLE_RATE'),
  });
  if (config.status === 'invalid') {
    return config;
  }

  const { SENTRY_DSN, SENTRY_ENVIRONMENT, SENTRY_RELEASE, SENTRY_TRACES_SAMPLE_RATE } = config.env;

  return {
    status: 'configured',
    options: {
      dsn: SENTRY_DSN,
      environment: SENTRY_ENVIRONMENT,
      ...(SENTRY_RELEASE && { release: SENTRY_RELEASE }),
      ...(SENTRY_TRACES_SAMPLE_RATE !== undefined && { tracesSampleRate: SENTRY_TRACES_SAMPLE_RATE }),
    },
  };
}

function readEnv(env: Env, name: string): string | undefined {
  const value = env[name]?.trim();

  return value === '' ? undefined : value;
}

function isDsn(value: string): boolean {
  const url = URL.parse(value);

  return (
    (url?.protocol === 'https:' || url?.protocol === 'http:') &&
    url.username !== '' &&
    url.password === '' &&
    /\/\d+$/.test(url.pathname) &&
    url.search === '' &&
    url.hash === ''
  );
}

const schema = {
  SENTRY_DSN: z.string().refine(isDsn, { error: 'SENTRY_DSN must be a public Sentry DSN' }),
  SENTRY_ENVIRONMENT: z.string(),
  SENTRY_RELEASE: z.string().optional(),
  SENTRY_TRACES_SAMPLE_RATE: z.coerce
    .number({ error: 'SENTRY_TRACES_SAMPLE_RATE must be a number from 0 to 1' })
    .min(0, { error: 'SENTRY_TRACES_SAMPLE_RATE must be a number from 0 to 1' })
    .max(1, { error: 'SENTRY_TRACES_SAMPLE_RATE must be a number from 0 to 1' })
    .optional(),
};
