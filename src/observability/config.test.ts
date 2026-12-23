import { describe, expect, it } from 'vitest';

import { readSentryConfig } from './config';

const dsn = 'https://public@sentry.example/1';

describe('runtime configuration', () => {
  it.each([undefined, '', '   '])('stays off with DSN %s, regardless of other variables', (value) => {
    expect(readSentryConfig({ SENTRY_DSN: value, SENTRY_TRACES_SAMPLE_RATE: 'bad' })).toEqual({ status: 'missing' });
  });

  it('returns only public options and trims explicit runtime values', () => {
    expect(
      readSentryConfig({
        SENTRY_DSN: dsn,
        SENTRY_ENVIRONMENT: ' staging ',
        SENTRY_RELEASE: ' commit ',
        SENTRY_AUTH_TOKEN: 'secret',
        SENTRY_TRACES_SAMPLE_RATE: '0.25',
      }),
    ).toEqual({
      status: 'configured',
      options: { dsn, environment: 'staging', release: 'commit', tracesSampleRate: 0.25 },
    });
  });

  it.each(['development', 'production', 'test'])('defaults environment for NODE_ENV %s with tracing off', (mode) => {
    expect(readSentryConfig({ SENTRY_DSN: dsn, NODE_ENV: mode, SENTRY_ENVIRONMENT: ' ' })).toEqual({
      status: 'configured',
      options: { dsn, environment: mode === 'development' ? 'development' : 'production' },
    });
  });

  it.each([
    'bad',
    'ftp://public@sentry.example/1',
    'https://sentry.example/1',
    'https://public:secret@sentry.example/1',
  ])('disables malformed or private DSN %s without revealing values', (value) => {
    const result = readSentryConfig({ SENTRY_DSN: value });
    expect(result).toEqual({ status: 'invalid', problems: ['SENTRY_DSN must be a public Sentry DSN'] });
    expect(JSON.stringify(result)).not.toContain(value);
  });

  it.each(['-1', '1.01', 'NaN', 'Infinity'])('disables invalid tracing rate %s', (rate) => {
    expect(readSentryConfig({ SENTRY_DSN: dsn, SENTRY_TRACES_SAMPLE_RATE: rate }).status).toBe('invalid');
  });

  it.each(['0', '1'])('accepts tracing boundary %s', (rate) => {
    expect(readSentryConfig({ SENTRY_DSN: dsn, SENTRY_TRACES_SAMPLE_RATE: rate })).toMatchObject({
      status: 'configured',
      options: { tracesSampleRate: Number(rate) },
    });
  });
});
