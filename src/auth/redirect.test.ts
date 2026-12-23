import { describe, expect, it } from 'vitest';

import { safeRedirect } from './redirect';

describe('internal redirects', () => {
  it.each(['/', '/account', '/account?view=settings#profile', '/search?q=https%3A%2F%2Fexample.com'])(
    'keeps the internal path %s',
    (path) => {
      expect(safeRedirect(path)).toBe(path);
    },
  );

  it.each([
    'https://example.com',
    '//example.com',
    '/\\example.com',
    '/path\\to',
    '/\t/example.com',
    '/\n/example.com',
    '/\u0000/example.com',
    '/\u007fexample.com',
    'javascript:alert(1)',
    'account',
    '',
    undefined,
    ['/account'],
  ])('rejects unsafe input %j', (value) => {
    expect(safeRedirect(value)).toBeUndefined();
  });

  it('validates URL-decoded search input before navigation', () => {
    const value = new URLSearchParams('redirect=%2F%5Cexample.com').get('redirect');
    expect(safeRedirect(value)).toBeUndefined();
  });
});
