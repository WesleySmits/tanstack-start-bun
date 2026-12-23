import { describe, expect, it, vi } from 'vitest';

import type { ClerkConfig } from './config';
import { resolveUser } from './session';

const configured: ClerkConfig = { status: 'configured', publishableKey: 'pk_test_example' };

describe('server user identity', () => {
  it('accepts a signed-in user without an organization and exposes only identity', async () => {
    await expect(
      resolveUser(configured, () => Promise.resolve({ isAuthenticated: true, userId: 'user_123', secret: 'hidden' })),
    ).resolves.toEqual({ userId: 'user_123' });
  });

  it.each([
    { isAuthenticated: false, userId: null },
    { isAuthenticated: false, userId: 'pending_user' },
    { isAuthenticated: true, userId: null },
    { isAuthenticated: true, userId: '' },
  ])('rejects unauthenticated or incomplete identity: %j', async (session) => {
    await expect(resolveUser(configured, () => Promise.resolve(session))).rejects.toMatchObject({
      name: 'AuthError',
      reason: 'unauthenticated',
    });
  });

  it.each<ClerkConfig>([{ status: 'missing' }, { status: 'invalid', problems: ['Invalid key'] }])(
    'rejects $status configuration without consulting Clerk',
    async (config) => {
      const readAuth = vi.fn(() => Promise.resolve({ isAuthenticated: true, userId: 'user_123' }));
      await expect(resolveUser(config, readAuth)).rejects.toMatchObject({ reason: 'not-configured' });
      expect(readAuth).not.toHaveBeenCalled();
    },
  );

  it('propagates unexpected Clerk failures instead of treating them as signed out', async () => {
    const error = new Error('Clerk unavailable');
    await expect(resolveUser(configured, () => Promise.reject(error))).rejects.toBe(error);
  });
});
