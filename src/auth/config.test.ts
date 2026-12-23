import { describe, expect, it } from 'vitest';

import { readClerkConfig } from './config';

const fakePublishableKey = `pk_test_${btoa('example.clerk.accounts.dev$')}`;
const secretKey = 'sk_test_fake';

describe('runtime Clerk configuration', () => {
  it('disables auth when keys are absent or blank', () => {
    expect(readClerkConfig({})).toEqual({ status: 'missing' });
    expect(readClerkConfig({ CLERK_PUBLISHABLE_KEY: ' ', CLERK_SECRET_KEY: '' })).toEqual({ status: 'missing' });
  });

  it.each(['test', 'live'])('accepts a consistent %s pair without retaining the secret', (environment) => {
    const key = fakePublishableKey.replace('pk_test_', `pk_${environment}_`);
    const config = readClerkConfig({
      CLERK_PUBLISHABLE_KEY: key,
      CLERK_SECRET_KEY: secretKey.replace('sk_test_', `sk_${environment}_`),
    });
    expect(config).toEqual({ status: 'configured', publishableKey: key });
  });

  it('supports the Vite alias and identical public variables', () => {
    const env = { VITE_CLERK_PUBLISHABLE_KEY: fakePublishableKey, CLERK_SECRET_KEY: secretKey };
    expect(readClerkConfig(env)).toEqual({ status: 'configured', publishableKey: fakePublishableKey });
    expect(readClerkConfig({ ...env, CLERK_PUBLISHABLE_KEY: fakePublishableKey })).toEqual({
      status: 'configured',
      publishableKey: fakePublishableKey,
    });
  });

  it.each([
    { CLERK_PUBLISHABLE_KEY: fakePublishableKey },
    { CLERK_SECRET_KEY: secretKey },
    { CLERK_PUBLISHABLE_KEY: secretKey, CLERK_SECRET_KEY: fakePublishableKey },
    { CLERK_PUBLISHABLE_KEY: 'pk_test_x', CLERK_SECRET_KEY: secretKey },
    { CLERK_PUBLISHABLE_KEY: fakePublishableKey, CLERK_SECRET_KEY: ' sk_test_secret ' },
    { CLERK_PUBLISHABLE_KEY: fakePublishableKey, CLERK_SECRET_KEY: 'sk_test_' },
  ])('disables incomplete or malformed configuration: %j', (env) => {
    expect(readClerkConfig(env)).toMatchObject({ status: 'invalid' });
  });

  it.each(['test', 'live'])('rejects %s public keys paired with the other environment', (environment) => {
    expect(
      readClerkConfig({
        CLERK_PUBLISHABLE_KEY: fakePublishableKey.replace('pk_test_', `pk_${environment}_`),
        CLERK_SECRET_KEY: secretKey.replace('sk_test_', `sk_${environment === 'test' ? 'live' : 'test'}_`),
      }),
    ).toMatchObject({ status: 'invalid' });
  });

  it('rejects conflicting public variables rather than silently choosing an instance', () => {
    expect(
      readClerkConfig({
        CLERK_PUBLISHABLE_KEY: fakePublishableKey,
        VITE_CLERK_PUBLISHABLE_KEY: fakePublishableKey.replace('pk_test_', 'pk_live_'),
        CLERK_SECRET_KEY: secretKey,
      }),
    ).toMatchObject({ status: 'invalid' });
  });

  it('never includes key values in invalid configuration', () => {
    const config = readClerkConfig({ CLERK_PUBLISHABLE_KEY: 'pk_private_input', CLERK_SECRET_KEY: secretKey });
    expect(JSON.stringify(config)).not.toContain(secretKey);
    expect(JSON.stringify(config)).not.toContain('pk_private_input');
  });
});
