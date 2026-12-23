import { isNotFound, isRedirect } from '@tanstack/react-router';

export function isExpectedError(error: unknown): boolean {
  if (isRedirect(error) || isNotFound(error)) {
    return true;
  }

  return (
    typeof error === 'object' && error !== null && 'name' in error && error.name === 'AuthError' && isAuthDenial(error)
  );
}

function isAuthDenial(error: object): boolean {
  if ('reason' in error && error.reason === 'unauthenticated') {
    return true;
  }

  return 'code' in error && (error.code === 'unauthenticated' || error.code === 'forbidden');
}
