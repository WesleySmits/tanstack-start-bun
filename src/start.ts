import { sentryGlobalFunctionMiddleware, sentryGlobalRequestMiddleware } from '@sentry/tanstackstart-react';
import { createCsrfMiddleware, createStart } from '@tanstack/react-start';

import { getAuthRequestMiddleware } from './auth/server';
import { errorSerialization } from './routing/errorSerialization';
import { safeErrorMiddleware } from './routing/serverErrors';

const csrfMiddleware = createCsrfMiddleware({ filter: (context) => context.handlerType === 'serverFn' });

export const startInstance = createStart(() => ({
  requestMiddleware: [sentryGlobalRequestMiddleware, csrfMiddleware, ...getAuthRequestMiddleware()],
  functionMiddleware: [sentryGlobalFunctionMiddleware, safeErrorMiddleware],
  serializationAdapters: [errorSerialization],
}));
