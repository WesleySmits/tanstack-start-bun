import { createRouter } from '@tanstack/react-router';

import { NotFoundPage } from './components/pages/NotFoundPage';
import { loadBrowserSentry } from './observability/client';
import { getSentryClientOptions } from './observability/server';
import { routeTree } from './routeTree.gen';
import { RouteError } from './routing/RouteError';
import { protectServerRouteErrors } from './routing/serverErrors';

export function getRouter() {
  const router = createRouter({
    routeTree,
    scrollRestoration: true,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: () => <NotFoundPage />,
    dehydrate: () => ({ sentry: getSentryClientOptions() }),
    hydrate: ({ sentry }) => {
      if (sentry) {
        void loadBrowserSentry(sentry, router);
      }
    },
  });
  if (import.meta.env.SSR) {
    protectServerRouteErrors(router);
  }

  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
