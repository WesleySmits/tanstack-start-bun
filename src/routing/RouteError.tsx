import { type ErrorComponentProps, useRouter, useRouterState } from '@tanstack/react-router';
import { useRef, useState } from 'react';

import { ErrorPage } from '../components/pages/ErrorPage';
import { useErrorReference } from '../observability/useErrorReference';

export function RouteError({ error }: ErrorComponentProps) {
  const router = useRouter();
  const loading = useRouterState({ select: (state) => state.isLoading });
  const retryInProgressRef = useRef(false);
  const [retrying, setRetrying] = useState(false);
  const reference = useErrorReference(error);

  const retry = async () => {
    if (retryInProgressRef.current || router.state.isLoading) {
      return;
    }

    retryInProgressRef.current = true;
    setRetrying(true);
    try {
      await router.invalidate({ sync: true }).catch(() => undefined);
    } finally {
      retryInProgressRef.current = false;
      setRetrying(false);
    }
  };

  return <ErrorPage onRetry={() => void retry()} retrying={retrying || loading} {...(reference && { reference })} />;
}
