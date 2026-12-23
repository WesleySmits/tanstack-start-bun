import { useMemo, useSyncExternalStore } from 'react';

import { ServerFailure } from '../routing/ServerFailure';
import { getBrowserSentry } from './client';

interface Report {
  reference: string | undefined;
  readonly listeners: Set<() => void>;
}

const reports = new WeakMap<object, Report>();

export function useErrorReference(error: unknown): string | undefined {
  const reportable = useMemo(
    () => (typeof error === 'object' && error !== null ? error : new Error('Route failed', { cause: error })),
    [error],
  );
  const subscribeToReport = useMemo(() => (listener: () => void) => subscribe(reportable, listener), [reportable]);

  return useSyncExternalStore(
    subscribeToReport,
    () => reports.get(reportable)?.reference,
    () => undefined,
  );
}

function subscribe(reportable: object, listener: () => void): () => void {
  let report = reports.get(reportable);
  if (!report) {
    const created: Report = { reference: undefined, listeners: new Set() };
    reports.set(reportable, created);
    void getBrowserSentry()
      .then((sentry) => {
        created.reference = reportable instanceof ServerFailure ? reportable.reference : sentry?.report(reportable);
        created.listeners.forEach((notify) => {
          notify();
        });
      })
      .catch(() => undefined);
    report = created;
  }

  const { listeners } = report;
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}
