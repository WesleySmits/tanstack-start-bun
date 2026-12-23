import { createServerFn } from '@tanstack/react-start';

import { authMiddleware, getClerkConfig } from './server';

export const getAuthClientConfig = createServerFn({ method: 'GET' }).handler(() => {
  const config = getClerkConfig();

  return { publishableKey: config.status === 'configured' ? config.publishableKey : null };
});

export const getCurrentUser = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(({ context }) => context.user);
