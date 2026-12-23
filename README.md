# TanStack Start template

Start a full-stack React app with one TanStack Start route, strict TypeScript, Storybook and a production build that runs on Bun. The default app runs without API keys or a database.

Use the [recipes](docs/recipes/README.md) to add services as you need them. See [checks](#checks) for local and CI commands, [contributing](CONTRIBUTING.md) for pull requests and [security](SECURITY.md) for private reports.

## Start a project

1. Select **Use this template** on GitHub and clone the resulting repository. Run the commands below from the repository root. Git is required for the Lefthook installation step. For a ZIP download, run `git init` first.
2. Replace the package name in `package.json`, the page title in `src/routes/__root.tsx`, and the placeholder route in `src/routes/index.tsx`.
3. Install Bun 1.5.0 (see `.bun-version`). Bun is the package manager, script runner, test runner for the tooling tests and production runtime; Node is not required (`bunfig.toml` runs Node-shebang tools on Bun). See [the Bun migration notes](docs/bun.md).
4. Run `bun install --frozen-lockfile` and `bun run dev`. Keep `private: true` in `package.json` to prevent accidental package publication.
5. Optional: run `bun run setup:ai` to add server-side AI, or skip it. You can add it later; see [the AI recipe](docs/recipes/ai.md).

The local server uses <http://localhost:3000>. For a production build, run `bun run build` and `bun run start`. Run `bun run smoke` after building to start the production server without Clerk keys and check `/`, a referenced JavaScript asset, protected auth RPC rejection and CSRF protection over HTTP. Set `SMOKE_URL` to check an already running server's HTML and JavaScript asset instead; that mode does not require a local build or check auth RPCs.

CI runs on GitHub-hosted Ubuntu runners (`ubuntu-latest`). The install fetches [the shared quality rules](https://github.com/WesleySmits/quality) at a pinned commit. No GitHub token is required.

## License

The template is available under the [MIT License](LICENSE). Keep the copyright and license notice with copies of the template. The optional Drizzle patch has [separate terms](THIRD_PARTY_NOTICES.md).

## Optional recipes

See [the recipe index](docs/recipes/README.md) for runtime environment validation,
Clerk authentication, a PostgreSQL/Drizzle setup and optional TanStack AI. Each recipe lists its
files, dependencies, configuration, and checks. The database recipe is opt-in;
this template does not install a database client or run migrations. TanStack
Query is deferred until a project has an agreed caching requirement.

## Production container

Build and run with Docker:

```sh
docker build --tag tanstack-start-template .
docker run --detach --name template --publish 127.0.0.1:3000:3000 tanstack-start-template
SMOKE_URL=http://127.0.0.1:3000/ bun run smoke
docker rm --force template
```

The multi-stage build uses the `oven/bun:1.5.0-slim` image with a frozen lockfile. It skips lifecycle scripts during installation, so repository Git hooks are not installed; the esbuild and lightningcss platform packages already contain their binaries. Nitro's `bun` preset serves with `Bun.serve`. The runtime runs `bun .output/server/index.mjs` as the non-root `bun` user and contains only Nitro's `.output` under `/app`.

`HOST` defaults to `0.0.0.0` and `PORT` to `3000`. Override them at container startup. Keep `HOST=0.0.0.0` for published ports; the host-side binding can remain loopback. `EXPOSE` is documentation, so map the actual container port when overriding it:

```sh
docker run --detach --name template --env PORT=8080 --publish 127.0.0.1:3000:8080 tanstack-start-template
```

For optional Clerk or Sentry integrations, pass configuration at runtime with `--env` or `--env-file` (for example `docker run --env-file .env.production …`). Their integration must support runtime configuration: `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `SENTRY_RELEASE` and `SENTRY_TRACES_SAMPLE_RATE` are optional inputs when that integration exists. This template runs without them. Never pass credentials as build arguments or copy env files into the image; `.env*` is excluded from the build context. Sentry sourcemap uploads belong in a separately configured release workflow.

## Storybook

Run `bun run storybook` and open <http://localhost:6006>. Stories are grouped as Foundations, Atoms, Molecules, Organisms, Templates, and Pages. Create a component with `bun run component:new <layer> <Name>`, for example `bun run component:new atoms PriceTag`; `bun run check:stories` fails when a component has no colocated story (see [the quality contract](docs/quality.md#scaffold-and-story-coverage)). Add `*.stories.tsx` files next to components; keep route stories outside `src/routes` so TanStack Router does not treat them as route files. Storybook uses the [React/Vite framework](https://storybook.js.org/docs/get-started/frameworks/react-vite). Add providers or mocks in `.storybook/preview.ts` when a component needs application context or server-only modules.

The Docs and Accessibility addons are enabled. `bun run storybook:build` creates the static Storybook; it is included in `bun run check:full` and CI. Storybook imports the application's global stylesheet. The theme toolbar defaults to dark cobalt and offers light teal. To use light mode in an app, set `data-theme="light"` on the document element; this also gives body-mounted overlay portals the same tokens.

`ContactPreferences` is a local form example with required typed `copy` supplied by its story fixture. Its required controls enforce validation; `FormField` supplies linked label, description, and error UI. The `required` prop on `FormField` displays an asterisk, so set `required` on the child control too. The success message belongs to the form consumer. Story Docs shows source imported from the working component; supply your own `ContactPreferencesCopy` when using it.

After `bun run build` and `bun run storybook:build`, run `bun run test:browser` for Chromium checks against the production app and static Storybook preview. The runner starts them on loopback ports 3008 and 6007. Local runs use at most two workers; CI keeps the Playwright default. First install the browser with `bun --bun x --no-install playwright install chromium` (CI may need `--with-deps`). The tests cover CSS layer precedence and SSR loading, form validation and submission, narrow viewport reflow, theme application, and axe accessibility.

### Reuse the design system

Edit `src/styles/tokens.css` to change colors, typography, spacing, control sizes, radii, shadows, and motion. The root route loads `src/styles/global.css` during server rendering; Storybook imports the same file. Components use CSS Modules and semantic tokens. Keep theme attributes on `<html>` so overlays mounted on the document body inherit the theme. Reduced-motion preferences disable component animation.

Import only the components you need, for example `src/components/atoms/Button/Button` or `src/components/molecules/Dialog/Dialog`. Atoms retain their native or Base UI control behavior; `Button` defaults to `type="button"`, `IconButton` requires an accessible label, and links remain anchors. FormField's `error` prop accepts an application error; client-side validation is only a user-interface aid and must be repeated on the server for real submissions.

The included set contains Button, IconButton, Link, Input, Textarea, Label, Checkbox, Radio, RadioGroup, Switch, Spinner, Separator, FormField, Select, Dialog, Menu, Tooltip, and Tabs. `ContactPreferences` demonstrates composition without sending or storing data. Dialog, Menu, and Tooltip take a focusable trigger that forwards props and refs, such as the included Button. Menu is for actions; use links for navigation.

`Select` uses a styled native single-select for browser keyboard behavior and reliable use inside dialogs. It includes its own visible label, accepts native validation and accessibility props, and reports a string through `onValueChange`. Use nonempty option values; the empty value is reserved for the optional placeholder. Add a searchable combobox only when a project needs it.

The browser suite checks WCAG 2.1 A/AA rules with axe in dark and light themes, plus keyboard interaction and focus behavior. Its URL marker gives the test runner sole ownership of axe scans; the normal Storybook Accessibility panel keeps automatic scanning. Automated checks do not replace testing with assistive technology. The Vitest Storybook addon is deliberately absent because version 10.6 does not support this repository's Vitest 5 pin.

## Set up each new GitHub repository

GitHub copies the template files, but repository rules need to be configured for each new repository. After the first CI run, open **Settings → Rules → Rulesets** and add an active branch ruleset for `main`:

1. Require pull requests before merging.
2. Require the `quality` status check from the **CI** workflow. Select it after the first run has reported a check.
3. For a solo repository, allow pull requests with zero required approvals. Block force pushes and deletions, and apply the ruleset to administrators so the CI gate cannot be bypassed by a direct push.

Check the ruleset with a pull request before relying on it. [GitHub ruleset instructions](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/creating-rulesets-for-a-repository).

## Server and client code

Route loaders run on the server for the first render and in the browser during client navigation. Keep secrets and database access inside a [server function](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions) or a `.server.ts` module called by that function. A loader can call the function from either environment:

```tsx
import { createFileRoute } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';

const getServerTime = createServerFn({ method: 'GET' }).handler(() => new Date().toISOString());

export const Route = createFileRoute('/time')({
  loader: () => getServerTime(),
});
```

Put database queries and secret handling in the server function's handler or in a `.server.ts` module it calls. Only return data that the browser is allowed to receive. See TanStack's [execution model](https://tanstack.com/start/latest/docs/framework/react/guide/execution-model) for other server and client boundaries. If you add a custom `src/start.ts`, follow TanStack's [CSRF middleware instructions](https://tanstack.com/start/latest/docs/framework/react/guide/server-functions) because the automatic middleware applies only when that file is absent.

## Optional Sentry

Set these variables in the server's **runtime environment**. The server passes only the public SDK options to the browser through router hydration; no `VITE_*` variables or rebuild are needed to change the DSN or environment.

| Variable                    | Behavior                                                                                                        |
| --------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `SENTRY_DSN`                | Public project DSN. Unset or blank disables Sentry on server and browser.                                       |
| `SENTRY_ENVIRONMENT`        | Optional; defaults to `development` with `NODE_ENV=development`, otherwise `production`.                        |
| `SENTRY_RELEASE`            | Optional release identifier, usually the commit SHA. Use the same value at build and runtime for uploaded maps. |
| `SENTRY_TRACES_SAMPLE_RATE` | Optional number from 0 to 1. Unset leaves tracing off.                                                          |

Malformed configuration disables tracking with one warning naming variables, never values. Configuration is read once per server process; restart to change it. `.env.example` lists the variables. Pass them explicitly when starting the production server; `bun run start` does not load `.env` itself.

The server registers request and server-function error middleware. The browser SDK loads in a separate chunk without blocking hydration, buffering up to 20 early errors/rejections during that load. Load failures leave the application available. Without a DSN, clone, CI and Storybook need no Sentry account and the browser downloads no SDK.

Privacy defaults disable automatic user information, cookies, HTTP headers/bodies, query parameters and local stack variables. No user identity, workspace or locale tags are added; Replay and profiling are not enabled. Error messages and URL paths can still contain application data: avoid placing sensitive values there or attaching them to events. The default route boundary reports caught browser failures; server loaders and server functions report on the server.

Redirects and not-found results are filtered on both runtimes. Expected auth denials match the auth module's public shape: `{ name: 'AuthError', reason: 'unauthenticated' }`; provider-independent `code: 'unauthenticated' | 'forbidden'` errors are also supported. Configuration errors such as `reason: 'not-configured'` and provider failures remain reportable. Sentry does not import Clerk or require its provider or keys. Sentry is first in the middleware arrays, with CSRF protection and optional Clerk middleware preserved. Do not filter every Clerk error or every HTTP 401/403.

For sourcemap upload, supply **build-only** `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT`. The plugin runs only for builds with all three non-empty values. Use `SENTRY_RELEASE` consistently at build and runtime. Without upload credentials, browser sourcemaps are disabled. Upload errors produce a warning; `bun run build` always removes maps, including compressed maps, from final `.output/public` output even if the build fails. Cleanup errors fail the build. Server-side maps are not publicly served. Keep build credentials out of the runtime environment and client variables.

Storybook uses its own Vite config and does not initialize Sentry or run uploads.

## Route error handling

The default route error page uses generic copy and never renders thrown values or stack traces. **Try again** invalidates the router, reruns loaders and resets the render boundary; a failed retry leaves the fallback usable. **Go home** performs a full navigation. Unknown URLs and explicit `notFound()` results use a separate 404 page without retry or reporting.

Server loader failures are replaced before dehydration. The registered Error serialization adapter also protects server-function responses: only a safe message and an optional event reference reach the browser. Keep secrets in server functions, never in loader data. Redirects, not-found results and auth response statuses retain their existing behavior; serialized auth errors expose the same generic message as other errors.

When Sentry is enabled, each caught exception object is reported once. Repeated handling reuses its reference; a new failure on retry receives its own event. Server references are not recaptured by the browser. References appear after hydration, keeping SSR and the first client render consistent. Without Sentry, no reference or browser SDK is loaded. References identify captured events; network delivery is not guaranteed. Use the shared reporting functions for any additional boundaries rather than calling the SDK a second time.

## Checks

See [the quality contract](docs/quality.md) for compiler roles, component and
content boundaries, CSS conventions and the shared `@wesley/quality` package.
`bun run typecheck` uses TypeScript 7. TypeScript 6 supplies typed ESLint's compiler
API for fixtures. `bun lint` runs the shared rules in one pass locally and in CI.
Run `bun run typecheck:ts6` or the development-only `bun run typecheck:rust` for
manual comparisons. First run `bun run setup:rust` to install the separate development
package. After its required checks, the Linux `quality` job also runs optional
TS7/Rust comparison steps and records their outcomes in its summary. It reuses
the prepared checkout without requesting another runner. The production Docker
build omits the experiment.

Two commands cover the checks. `bun run check` remains an alias for `bun run check:local`.

| Command               | Runs                                                                                                                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run check:local` | `check:static` (route generation, TypeScript 7, `bun lint`, Stylelint, `bun fmt`, Fallow, story coverage), then `test:local`. No ESLint pass, builds, browser or container checks.                       |
| `bun run check:full`  | `check:static`, every Vitest and Node test, the production and Storybook builds, `bun run test:browser`, `bun run smoke` and `bun test scripts/smoke.test.mjs`. It needs Chromium (see Storybook above). |

Local checks compare your work with the merge base of `origin/main`. Set `CHECK_BASE` to another fetched ref when needed. See [test selection](docs/quality-verification.md#local-test-selection) for coverage and limitations.

The [CI workflow](.github/workflows/ci.yml) runs the full suite, [AI setup verification](docs/recipes/ai.md#verification) and container checks for pushes and pull requests to `main`. Pull requests targeting other branches run the local suite against their base. Both report the same `quality` check.

Hooks check staged code without rewriting it. Run `bun run lint:fix` or `bun run format` to apply fixes. Route generation runs before typechecking. TanStack loads `src/start.ts` and exposes RPCs in `src/auth/functions.ts` without ordinary imports, so Fallow treats both as entry points.

Clerk is available as an optional authentication foundation. No database or deployment provider is assumed.

## Optional Clerk authentication

Public pages work without Clerk keys. To enable Clerk, set `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in the server's runtime environment (or `.env` during local development), then restart the server. `.env.example` contains empty placeholders. `VITE_CLERK_PUBLISHABLE_KEY` is accepted as a fallback; if both public variables are set, they must agree. Prefer `CLERK_PUBLISHABLE_KEY` so configuration is supplied at runtime rather than baked into the client bundle.

The server checks key format and matching test/live environments. Missing, incomplete, conflicting or malformed configuration disables Clerk; invalid configuration logs variable names and causes, never values. This check does not prove that keys are active or belong to the same Clerk instance. Only the publishable key is returned to the browser. Never use a `VITE_` variable for a secret.

`AuthProvider` supplies Clerk context only when configuration is valid. Only render components using Clerk hooks beneath an enabled provider. The template does not include a login page, custom authentication flow or organization requirement.

Protect each server function explicitly:

```ts
import { createServerFn } from '@tanstack/react-start';

import { authMiddleware } from './auth/server';

const getProtectedData = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(({ context }) => ({ userId: context.user.userId }));
```

`getCurrentUser` in `src/auth/functions.ts` is a protected example. `requireUser` is available for server-only access checks. Both derive identity from Clerk's verified user session, never client input. Pending sessions, anonymous requests and requests without valid configuration are rejected before protected handlers run. Auth middleware responds with 401 for an anonymous request or 503 when auth is unconfigured. Route guards may improve navigation but do not secure server actions; projects must also enforce ownership of protected data.

The custom `src/start.ts` keeps TanStack's CSRF middleware enabled for all server-function requests, including when Clerk is disabled. Cross-origin requests and requests without origin verification headers are rejected. Do not remove it when adding other middleware.

For future login redirects, `safeRedirect` in `src/auth/redirect.ts` accepts only internal absolute paths. Validate decoded search input once, use `/` as a fallback, and never decode the accepted result again. It does not add a login flow.
