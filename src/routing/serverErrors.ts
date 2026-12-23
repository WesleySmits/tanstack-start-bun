import { captureException, isEnabled } from '@sentry/tanstackstart-react';
import type { AnyRouter } from '@tanstack/react-router';
import { createMiddleware, createServerOnlyFn } from '@tanstack/react-start';

import { isExpectedError } from '../observability/expected';
import { ServerFailure } from './ServerFailure';

const failures = new WeakMap<object, ServerFailure>();

export const safeServerFailure = createServerOnlyFn((error: unknown) => {
  if (error instanceof ServerFailure) {
    return error;
  }

  const identity = typeof error === 'object' && error !== null ? error : new Error('Route failed', { cause: error });
  const existing = failures.get(identity);
  if (existing) {
    return existing;
  }

  const reference = isEnabled() && !isExpectedError(error) ? captureException(identity) : undefined;
  const failure = new ServerFailure(reference);
  failures.set(identity, failure);

  return failure;
});

export const safeErrorMiddleware = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (isExpectedError(error)) {
      throw error;
    }

    const exception = error instanceof Error ? error : new Error('Server function failed', { cause: error });
    safeServerFailure(exception);

    throw exception;
  }
});

/** SSR loaders are caught by the router, before request middleware can observe them. */
export const protectServerRouteErrors = createServerOnlyFn((router: AnyRouter) => {
  const load = router.load;
  router.load = async (...args: Parameters<typeof load>) => {
    await load(...args);
    router.stores.setMatches(
      router.stores.matches
        .get()
        .map((match) =>
          match.status === 'error' && !isExpectedError(match.error)
            ? { ...match, error: safeServerFailure(match.error) }
            : match,
        ),
    );
  };
});
