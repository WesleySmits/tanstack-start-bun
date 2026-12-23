type AuthErrorReason = 'not-configured' | 'unauthenticated';

export class AuthError extends Error {
  public readonly reason: AuthErrorReason;

  public constructor(reason: AuthErrorReason) {
    super(reason === 'not-configured' ? 'Authentication is not configured' : 'Not signed in');
    this.name = 'AuthError';
    this.reason = reason;
  }
}
