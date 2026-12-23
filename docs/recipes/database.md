# PostgreSQL and Drizzle

## Files and dependencies

This is an optional recipe, not an installed database integration.

- Add `drizzle-orm` and `postgres` as runtime dependencies.
- Add `drizzle-kit` and `eslint-plugin-drizzle@0.2.3` as development dependencies.
- Pin compatible stable releases for a new project. For an existing project,
  preserve its ORM and driver versions; lint guards do not require an ORM upgrade.
- Keep the server-only client in `src/db/client.server.ts`, schema in
  `src/db/schema.ts`, and migration configuration in `drizzle.config.ts`.
- Add `db:generate` and `db:migrate` scripts and commit the generated migration
  files with their journal. Schema changes require a separate reviewed migration.

## Configuration and boundaries

Document `DATABASE_URL` in `.env.example` without credentials. Validate the
configured URL at runtime with the environment recipe. Creating the client must
not run a migration or require a database during builds or Storybook.

Loaders call server functions. Server functions authorize the operation before
calling the database module, and return only the current user's permitted data.
Define `db` for a client and `tx` for a transaction so the lint guards can recognize
both. Keep ownership/company filters in every relevant read and write.

## Write guards

Keep `eslint-plugin-drizzle` pinned exactly to 0.2.3 and copy the included
`patches/eslint-plugin-drizzle@0.2.3.patch` into the project. Register it in
`package.json`, preserving existing patches:

```json
"patchedDependencies": {
  "eslint-plugin-drizzle@0.2.3": "patches/eslint-plugin-drizzle@0.2.3.patch"
}
```

Run `bun install` to install dependencies and update `bun.lock`.
The patch inspects each write's own call chain. The original plugin can miss an
unfiltered write after an unrelated `.where()` call, so enabling its rules without
the patch is insufficient. The template's default `package.json` does not register the
patch because the database dependency is optional.

These rules require a separate ESLint 10 check. The default Bun lint task does
not load an ESLint config. Add the following to your database project's flat
config, alongside its TypeScript parser configuration:

```js
import drizzle from 'eslint-plugin-drizzle';

const databaseRules = {
  plugins: { drizzle },
  rules: {
    'drizzle/enforce-delete-with-where': ['error', { drizzleObjectName: ['db', 'tx'] }],
    'drizzle/enforce-update-with-where': ['error', { drizzleObjectName: ['db', 'tx'] }],
  },
};
```

Include `databaseRules` in the config array and run ESLint on the database
modules in CI. These rules guard `.where()` presence
for the named clients; they do not prove ownership, filter correctness, or catch
every possible alias. Add a name to the rule options whenever a different client
binding is introduced. Keep broad maintenance writes outside ordinary app flows
and behind specific approval; do not suppress a rule to make app lint pass.

## Verification

1. Test missing/invalid/valid database configuration without contacting a server.
2. Prove the lint config rejects unfiltered update/delete calls for `db` and `tx`,
   also after a previous `.where()` in the same or another file. Accept filtered
   calls, reject a `.where` property that is not called, and leave unrelated
   `Map.delete` calls alone.
3. Run the project's lint, types, tests, build, and static-analysis checks.
4. With a disposable database, apply the intended migration, save and reopen a
   record, and prove another user's/company's records remain inaccessible.
5. For affected UI flows, update the project's verification recipe and capture
   browser evidence. Missing database or account access is blocked, not passed.

See [Drizzle's migration guide](https://orm.drizzle.team/docs/migrations) and
[the lint plugin](https://github.com/drizzle-team/drizzle-orm/blob/main/eslint-plugin-drizzle/readme.md).
