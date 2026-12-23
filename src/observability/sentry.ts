import { init } from '@sentry/tanstackstart-react';

import type { SentryOptions } from './config';
import { isExpectedError } from './expected';
import { stripPrivateData } from './privacy';

type InitOptions = NonNullable<Parameters<typeof init>[0]>;

export function initSentry(options: SentryOptions, integrations?: InitOptions['integrations']): void {
  init({
    ...options,
    /**
     * Identity-based reporting handles repeats. Message-based Dedupe would lose fresh retry events
     * while captureException still returns an id, on both server and browser.
     */
    integrations: (defaults) => {
      const configured = typeof integrations === 'function' ? integrations(defaults) : (integrations ?? defaults);

      return configured.filter((integration) => integration.name !== 'Dedupe');
    },
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
    beforeSend: (event, hint) => {
      if (isExpectedError(hint.originalException)) {
        return null;
      }

      stripPrivateData(event);

      return event;
    },
  });
}
