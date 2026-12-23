import type { Event } from '@sentry/tanstackstart-react';
import { expect, it } from 'vitest';

import { stripPrivateData } from './privacy';

it('removes request and identity data, query strings in browser breadcrumbs, and frame variables', () => {
  const event: Event = {
    user: { id: 'private-user' },
    request: {
      url: 'https://app.example/path?token=private-query#private-fragment',
      method: 'POST',
      headers: { authorization: 'private-header' },
      cookies: { session: 'private-cookie' },
      data: 'private-body',
      query_string: 'token=private-query',
    },
    breadcrumbs: [
      { category: 'fetch', data: { url: '/api?token=private-query', status_code: 500 } },
      { category: 'navigation', data: { from: '/?email=private-query', to: '/account#private-fragment' } },
    ],
    exception: {
      values: [
        { value: 'Failure', stacktrace: { frames: [{ filename: 'app.js', vars: { secret: 'private-local' } }] } },
      ],
    },
  };
  stripPrivateData(event);
  expect(event.request).toEqual({ url: 'https://app.example/path', method: 'POST' });
  expect(event.breadcrumbs).toEqual([
    { category: 'fetch', data: { url: '/api', status_code: 500 } },
    { category: 'navigation', data: { from: '/', to: '/account' } },
  ]);
  expect(JSON.stringify(event)).not.toContain('private-');
  expect(event.exception?.values?.[0]?.value).toBe('Failure');
});
