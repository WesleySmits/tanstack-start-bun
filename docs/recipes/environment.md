# Runtime environment

## Files and dependencies

- `src/config/server-env.ts` validates explicit snapshots with `@t3-oss/env-core`.
- `src/auth/config.ts` and `src/observability/config.ts` define Zod schemas and
  integration-specific rules.
- Their `server.ts` modules read `process.env` at runtime and cache the decision.
- `.env.example` documents variables without credentials.
- `package.json` and the lockfile pin T3 Env and Zod.

## Configuration contract

Keep optional integrations in three states: `missing`, `invalid`, or `configured`.
Check whether an integration is enabled before validating its required variables.
For example, Sentry stays off without a DSN even if its unused tracing value is
invalid. Invalid Clerk configuration rejects protected calls while public pages
remain available.

Define schemas at module scope, but call `readServerEnv` from a runtime reader.
Do not create a module-level environment instance from `process.env`, require
credentials during builds, or use `skipValidation`.

Pass only the variables the integration uses. Schema errors must use fixed
messages naming the variable, never values. Preserve domain checks such as
matching Clerk test/live keys; a valid string alone does not prove a valid pair.

The validator copies the snapshot before parsing. It does not mutate `process.env`
or retain unrelated variables. Server configuration reaches the browser only
through an explicit public projection. The complete validated object must not be
returned from a loader or server function.

Clerk and Sentry public options are hydrated from the server's runtime decision.
Keep this behavior so one container image can run with different configuration.
Use a `VITE_` variable only for deliberately public, build-time configuration.

## Verification

1. Test missing, blank, invalid, and valid configuration; assert output and
   diagnostics exclude secret values.
2. Test the integration's cross-variable constraints and public projection.
3. Run `bun run check:full` (which includes `bun run smoke`) without provider credentials.
4. Inspect the built client for a deliberately fake server-secret marker and
   configuration modules that should remain server-only.
5. Test runtime configuration on the same build with fake values, without sending
   requests to a real provider. Add a receiver fixture when SDK initialization
   would otherwise send traffic.

See [T3 Env core](https://env.t3.gg/docs/core) for schema inference and
[Start's execution model](https://tanstack.com/start/latest/docs/framework/react/guide/execution-model)
for server/client boundaries.
