import { captureException, isEnabled, tanstackRouterBrowserTracingIntegration } from '@sentry/tanstackstart-react';
import type { AnyRouter } from '@tanstack/react-router';

import type { SentryOptions } from './config';
import { isExpectedError } from './expected';
import { initSentry } from './sentry';

const references = new WeakMap<object, string>();

export function start(options: SentryOptions, router: AnyRouter): void {
  initSentry(options, (defaults) => [
    ...defaults,
    ...(options.tracesSampleRate === undefined ? [] : [tanstackRouterBrowserTracingIntegration(router)]),
  ]);
}

export function report(error: unknown): string | undefined {
  if (!isEnabled() || isExpectedError(error)) {
    return undefined;
  }

  if (typeof error !== 'object' || error === null) {
    return captureException(error);
  }

  const existing = references.get(error);
  if (existing) {
    return existing;
  }

  const reference = captureException(error);
  references.set(error, reference);

  return reference;
}

export function reportUnhandled(error: unknown): void {
  if (typeof error === 'object' && error !== null && references.has(error)) {
    return;
  }

  const reference = captureException(error, { mechanism: { type: 'generic', handled: false } });
  if (typeof error === 'object' && error !== null) {
    references.set(error, reference);
  }
}
