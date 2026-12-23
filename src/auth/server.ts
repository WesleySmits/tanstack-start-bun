import { auth, clerkMiddleware } from '@clerk/tanstack-react-start/server';
import { createIsomorphicFn, createMiddleware, createServerOnlyFn } from '@tanstack/react-start';
import { setResponseStatus } from '@tanstack/react-start/server';

import { AuthError } from './AuthError';
import { type ClerkConfig, readClerkConfig } from './config';
import { resolveUser } from './session';

let clerkConfig: ClerkConfig | undefined;

export const getClerkConfig = createServerOnlyFn(() => {
  if (!clerkConfig) {
    clerkConfig = readClerkConfig(process.env);
    if (clerkConfig.status === 'invalid') {
      console.warn(`Clerk auth is off: ${clerkConfig.problems.join('; ')}.`);
    }
  }

  return clerkConfig;
});

/** The SDK reads CLERK_SECRET_KEY from the server environment, not dynamic keys. */
export const getAuthRequestMiddleware = createIsomorphicFn()
  .server(() => {
    const config = getClerkConfig();

    return config.status === 'configured' ? [clerkMiddleware({ publishableKey: config.publishableKey })] : [];
  })
  .client(() => []);

export const requireUser = createServerOnlyFn(() =>
  resolveUser(getClerkConfig(), () => auth({ acceptsToken: 'session_token', treatPendingAsSignedOut: true })),
);

/** Attach explicitly to each protected server function; public functions remain public. */
export const authMiddleware = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  try {
    const user = await requireUser();

    return await next({ context: { user } });
  } catch (error) {
    if (error instanceof AuthError) {
      setResponseStatus(error.reason === 'unauthenticated' ? 401 : 503);
    }

    throw error;
  }
});
