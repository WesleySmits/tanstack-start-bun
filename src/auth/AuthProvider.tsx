import { ClerkProvider } from '@clerk/tanstack-react-start';
import type { ReactNode } from 'react';

/** Clerk hooks may only be used in descendants when a publishable key is available. */
export function AuthProvider({
  children,
  publishableKey,
}: Readonly<{ children: ReactNode; publishableKey: string | null }>) {
  if (!publishableKey) {
    return children;
  }

  return <ClerkProvider publishableKey={publishableKey}>{children}</ClerkProvider>;
}
