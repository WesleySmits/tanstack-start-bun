import { createMiddleware, executeMiddleware } from '@tanstack/react-start';
import { runWithStartContext } from '@tanstack/start-storage-context';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const fakePublishableKey = `pk_test_${btoa('example.clerk.accounts.dev$')}`;
const clerk = vi.hoisted(() => ({ auth: vi.fn(), middleware: vi.fn(), status: vi.fn() }));

vi.mock('@clerk/tanstack-react-start/server', () => ({ auth: clerk.auth, clerkMiddleware: clerk.middleware }));
vi.mock('@tanstack/react-start/server', () => ({ setResponseStatus: clerk.status }));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubEnv('CLERK_PUBLISHABLE_KEY', undefined);
  vi.stubEnv('VITE_CLERK_PUBLISHABLE_KEY', undefined);
  vi.stubEnv('CLERK_SECRET_KEY', undefined);
});

function configureClerk() {
  vi.stubEnv('CLERK_PUBLISHABLE_KEY', fakePublishableKey);
  vi.stubEnv('CLERK_SECRET_KEY', 'sk_test_fake');
}

async function protectedCall() {
  const { authMiddleware } = await import('./server');
  const handler = vi.fn((user: { userId: string }) => user);
  const action = createMiddleware({ type: 'function' })
    .middleware([authMiddleware])
    .server(({ context, next }) => {
      handler(context.user);

      return next();
    });
  const result = await runWithStartContext(
    {
      getRouter: () => {
        throw new Error('Middleware tests do not use the router');
      },
      request: new Request('https://app.example/_serverFn/protected-test'),
      startOptions: {},
      contextAfterGlobalMiddlewares: {},
      executedRequestMiddlewares: new Set(),
      handlerType: 'serverFn',
    },
    () =>
      executeMiddleware([action], 'server', {
        method: 'POST',
        data: { userId: 'attacker' },
        context: { user: { userId: 'attacker' } },
        serverFnMeta: { id: 'protected-test' },
      }),
  );

  return { result, handler };
}

describe('protected server middleware', () => {
  it('requireUser rejects a pending session with a user id', async () => {
    configureClerk();
    clerk.auth.mockResolvedValue({ isAuthenticated: false, userId: 'pending_user' });
    const { requireUser } = await import('./server');
    await expect(requireUser()).rejects.toMatchObject({ reason: 'unauthenticated' });
  });

  it('rejects unconfigured auth before reading a session or executing the handler', async () => {
    const { result, handler } = await protectedCall();
    expect(result.error).toMatchObject({ reason: 'not-configured' });
    expect(handler).not.toHaveBeenCalled();
    expect(clerk.auth).not.toHaveBeenCalled();
    expect(clerk.status).toHaveBeenCalledWith(503);
  });

  it('rejects signed-out sessions before the handler', async () => {
    configureClerk();
    clerk.auth.mockResolvedValue({ isAuthenticated: false, userId: null });
    const { result, handler } = await protectedCall();
    expect(result.error).toMatchObject({ reason: 'unauthenticated' });
    expect(handler).not.toHaveBeenCalled();
    expect(clerk.status).toHaveBeenCalledWith(401);
  });

  it('replaces forged client identity with the verified server identity', async () => {
    configureClerk();
    clerk.auth.mockResolvedValue({ isAuthenticated: true, userId: 'verified_user' });
    const { result, handler } = await protectedCall();
    expect(result.error).toBeUndefined();
    expect(handler).toHaveBeenCalledExactlyOnceWith({ userId: 'verified_user' });
    expect(clerk.auth).toHaveBeenCalledWith({ acceptsToken: 'session_token', treatPendingAsSignedOut: true });
  });
});

describe('optional request middleware', () => {
  it('does not initialize Clerk without keys', async () => {
    const { getAuthRequestMiddleware } = await import('./server');
    expect(getAuthRequestMiddleware()).toEqual([]);
    expect(clerk.middleware).not.toHaveBeenCalled();
  });

  it('passes only the public key to Clerk, leaving the secret in the server environment', async () => {
    configureClerk();
    const { getAuthRequestMiddleware } = await import('./server');
    getAuthRequestMiddleware();
    expect(clerk.middleware).toHaveBeenCalledWith({
      publishableKey: fakePublishableKey,
    });
  });
});
