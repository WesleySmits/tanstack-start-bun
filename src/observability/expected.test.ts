import { notFound, redirect } from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';

import { AuthError } from '../auth/AuthError';
import { isExpectedError } from './expected';

describe('expected control flow', () => {
  it('accepts router control flow and explicit auth denials, including serialized errors', () => {
    expect(isExpectedError(redirect({ to: '/' }))).toBe(true);
    expect(isExpectedError(notFound())).toBe(true);
    expect(isExpectedError(new AuthError('unauthenticated'))).toBe(true);
    expect(isExpectedError({ name: 'AuthError', reason: 'unauthenticated' })).toBe(true);
    expect(isExpectedError(Object.assign(new Error('Sign in'), { name: 'AuthError', code: 'unauthenticated' }))).toBe(
      true,
    );
    expect(isExpectedError({ name: 'AuthError', code: 'forbidden' })).toBe(true);
  });

  it.each([
    new Error('Database unavailable'),
    new AuthError('not-configured'),
    { name: 'AuthError', code: 'not-configured' },
    { name: 'AuthError', code: 'provider-unavailable' },
    { name: 'AuthError', code: 'no-workspace' },
    { status: 401 },
    { code: 'forbidden' },
    'unauthenticated',
    null,
  ])('preserves unexpected error %j', (error) => {
    expect(isExpectedError(error)).toBe(false);
  });
});
