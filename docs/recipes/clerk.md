# Clerk authentication

## Files and dependencies

The included `src/auth/` modules own configuration, the provider, session checks,
safe redirects, and protected server functions. `src/start.ts` owns request and
function middleware. The existing `@clerk/tanstack-react-start` and `@clerk/shared`
pins and runtime-environment recipe provide their dependencies.

## Configuration

Supply `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` at server startup. The optional
`VITE_CLERK_PUBLISHABLE_KEY` alias must match the primary public key when both exist.
Keys must have matching test/live prefixes. A valid pair's format does not prove
the keys are active or belong to the same instance.

Public pages work without keys. Render components that use Clerk hooks only under
an enabled `AuthProvider`. Do not add organization requirements or a custom login
flow until the project needs them.

## Protect a server function

Attach `authMiddleware` explicitly to each protected function:

```ts
const getAccount = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(({ context }) => ({ userId: context.user.userId }));
```

Import `createServerFn` from `@tanstack/react-start` and `authMiddleware` from the
project's `src/auth/server`. Derive identity from the server context, then enforce
ownership in the data operation. A route guard alone does not authorize writes.
Return only fields the current user may receive.

Retain `createCsrfMiddleware` in `src/start.ts` when changing middleware. Preserve
Sentry's middleware and the safe error serialization adapters too.

## Verification

- Run the existing configuration, session, redirect, and middleware tests.
- Run `bun run check:full` (which includes `bun run smoke`) without keys; anonymous and cross-origin
  protected requests must be rejected.
- Check public pages in a browser without keys. A real signed-in flow requires an
  authorized test account and provider access; report missing access as blocked.
- For project-specific persistence, prove another user's record cannot be read
  or changed, then reload/reopen the saved result.

See the root README for runtime values and
[Clerk's Start integration](https://clerk.com/docs/tanstack-react-start/getting-started/quickstart).
