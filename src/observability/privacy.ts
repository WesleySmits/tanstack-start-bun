import type { Event } from '@sentry/tanstackstart-react';

export function stripPrivateData(event: Event): void {
  delete event.user;
  stripRequest(event.request);
  stripBreadcrumbs(event.breadcrumbs);
  for (const exception of event.exception?.values ?? []) {
    for (const frame of exception.stacktrace?.frames ?? []) {
      delete frame.vars;
    }
  }
}

function withoutQuery(value: string): string {
  return value.split(/[?#]/, 1)[0] ?? '';
}

/** SDK collection flags do not sanitize every browser URL or data attached by application code. */
function stripRequest(request: Event['request']): void {
  if (request) {
    delete request.cookies;
    delete request.headers;
    delete request.data;
    delete request.query_string;
    if (request.url) {
      request.url = withoutQuery(request.url);
    }
  }
}

function stripBreadcrumbs(breadcrumbs: Event['breadcrumbs']): void {
  for (const breadcrumb of breadcrumbs ?? []) {
    const data: Record<string, unknown> | undefined = breadcrumb.data;
    if (!data) {
      continue;
    }

    for (const key of ['url', 'from', 'to']) {
      const value = data[key];
      if (typeof value === 'string') {
        data[key] = withoutQuery(value);
      }
    }
  }
}
