import { createRootRoute, HeadContent, Outlet, Scripts } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { AuthProvider } from '../auth/AuthProvider';
import { getAuthClientConfig } from '../auth/functions';

import appStyles from '../styles/global.css?url';
import layerOrder from '../styles/layers.css?raw';

export const Route = createRootRoute({
  loader: () => getAuthClientConfig(),
  head: () => ({
    links: [{ rel: 'stylesheet', href: appStyles }],
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'TanStack Start template' },
    ],
  }),
  staleTime: Infinity,
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootComponent() {
  const { publishableKey } = Route.useLoaderData();

  return (
    <AuthProvider publishableKey={publishableKey}>
      <Outlet />
    </AuthProvider>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <style href="css-layer-order" precedence="layers">
          {layerOrder}
        </style>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}
