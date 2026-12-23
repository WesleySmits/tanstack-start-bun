import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { AuthProvider } from './AuthProvider';

const clerkProvider = vi.hoisted(() => vi.fn());

vi.mock('@clerk/tanstack-react-start', () => ({
  ClerkProvider: ({ children, publishableKey }: { children: ReactNode; publishableKey: string }) => {
    clerkProvider(publishableKey);

    return children;
  },
}));

describe('optional auth provider', () => {
  it('renders public content without mounting Clerk', () => {
    clerkProvider.mockClear();
    expect(
      renderToStaticMarkup(
        <AuthProvider publishableKey={null}>
          <h1>Public</h1>
        </AuthProvider>,
      ),
    ).toBe('<h1>Public</h1>');
    expect(clerkProvider).not.toHaveBeenCalled();
  });

  it('mounts Clerk with the runtime publishable key', () => {
    clerkProvider.mockClear();
    expect(
      renderToStaticMarkup(
        <AuthProvider publishableKey="pk_test_example">
          <h1>Public</h1>
        </AuthProvider>,
      ),
    ).toBe('<h1>Public</h1>');
    expect(clerkProvider).toHaveBeenCalledWith('pk_test_example');
  });
});
