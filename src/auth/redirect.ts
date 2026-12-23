/** Validate the decoded input once; do not decode the returned path again. */
export function safeRedirect(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
    return undefined;
  }

  if (
    value.includes('\\') ||
    Array.from(value).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
  ) {
    return undefined;
  }

  const base = 'https://internal.invalid';

  return new URL(value, base).origin === base ? value : undefined;
}
