import { wrapFetchWithSentry } from '@sentry/tanstackstart-react';
import handler, { createServerEntry } from '@tanstack/react-start/server-entry';

import { initSentryServer } from './observability/server';

export default createServerEntry(initSentryServer() ? wrapFetchWithSentry(handler) : handler);
