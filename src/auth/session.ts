import { AuthError } from './AuthError';
import type { ClerkConfig } from './config';

interface SessionAuth {
  isAuthenticated: boolean;
  userId: string | null;
}

export async function resolveUser(
  config: ClerkConfig,
  readAuth: () => Promise<SessionAuth>,
): Promise<{ userId: string }> {
  if (config.status !== 'configured') {
    throw new AuthError('not-configured');
  }

  const session = await readAuth();
  if (!session.isAuthenticated || !session.userId) {
    throw new AuthError('unauthenticated');
  }

  return { userId: session.userId };
}
