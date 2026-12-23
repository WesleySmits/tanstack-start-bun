import type { AnyRouter } from '@tanstack/react-router';

import type * as BrowserSentry from './browser';
import type { SentryOptions } from './config';

let loading: Promise<typeof BrowserSentry | undefined> | undefined;

export function loadBrowserSentry(
  options: SentryOptions,
  router: AnyRouter,
): Promise<typeof BrowserSentry | undefined> {
  if (loading) {
    return loading;
  }

  const early: unknown[] = [];
  const keep = (error: unknown): void => {
    if (early.length < 20) {
      early.push(error);
    }
  };

  const handleError = (event: ErrorEvent): void => {
    keep(event.error ?? event.message);
  };

  const handleRejection = (event: PromiseRejectionEvent): void => {
    keep(event.reason);
  };

  window.addEventListener('error', handleError);
  window.addEventListener('unhandledrejection', handleRejection);

  loading = import('./browser')
    .then((sentry: typeof BrowserSentry) => {
      sentry.start(options, router);
      early.forEach(sentry.reportUnhandled);

      return sentry;
    })
    .catch(() => {
      console.warn('Sentry could not start; the application remains available.');

      return undefined;
    })
    .finally(() => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    });

  return loading;
}

export function getBrowserSentry(): Promise<typeof BrowserSentry | undefined> {
  return loading ?? Promise.resolve(undefined);
}
