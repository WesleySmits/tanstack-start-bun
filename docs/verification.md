# Change verification

Use this checklist to choose evidence for a change. Name each behavior the diff
affects, then pick the cheapest check that would fail if that behavior broke.
Rows the change does not touch need no entry. `bun run check:local` stays the
baseline; this list decides what to add to it.

## Select evidence

| Affected behavior                              | Evidence                                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Pure logic, config parsing, middleware         | Focused Vitest test, run by `bun run check:local`                                         |
| Build output, server functions over HTTP, CSRF | `bun run build`, then `bun run smoke`                                                     |
| Rendered component states, keyboard, CSS       | Stories for each state; one spec via `bun run test:browser tests/<file>.spec.ts`          |
| Route, loader, SSR or a whole user flow        | Browser check on `bun run dev` or the built app, naming the URL, viewport and steps taken |

`bun run test:browser` starts both the production app and the Storybook preview, so
even a single spec needs `bun run build` and `bun run storybook:build` first. Docs-only
and tooling-only changes rely on `bun run check:local` and CI.

The public baseline needs no credentials. Run the app without Clerk or Sentry
variables; `bun run smoke` clears the Clerk keys itself. Signed-in checks need an
authorized test account and provider access.

## Checklist

- **Direct load and client navigation.** Loaders run on the server for the first
  request and in the browser after a `<Link>` navigation. Reload the affected URL,
  then reach it from another route. Both paths show the same data and state.
- **SSR and hydration.** The server HTML already contains the content and styles;
  check with JavaScript disabled, as `tests/css-layers.spec.ts` does for `/`. On
  `bun run dev`, the console shows no hydration mismatch. Values that differ between
  server and browser (time, locale, random IDs, `window`) render after hydration,
  as error references do.
- **Guest and signed-in.** Public pages render for a guest with and without Clerk
  keys. A protected server function answers 503 without keys and 401 for a guest
  with keys. Signed-in results need the test account; without one, record them
  as blocked.
- **Server authorization and CSRF.** Call a protected server function directly
  over HTTP, bypassing the route and its guard, as `scripts/auth-smoke.mjs` does.
  Anonymous calls fail, and cross-origin or headerless calls get 403. For owned
  data, prove that another user can neither read nor change the record. Run
  `bun run smoke` when `src/start.ts` or auth middleware changes.
- **Loading, empty and error states.** Throttle the network, return empty data
  and make the loader or server function throw. Pending UI appears and clears;
  empty data has its own message; a failure shows the generic error page with
  no thrown details. An unknown URL shows the 404 page.
- **Keyboard and focus.** Tab through the changed controls in order, with visible
  focus on each. Escape closes an overlay and returns focus to its trigger. After
  a navigation or submission, focus lands on the new content or the result
  message. Automated axe checks cover stories, not routes.
- **Narrow viewport.** At 390 px wide, the width the browser suite uses, the page
  has no horizontal overflow, long text wraps and every control stays reachable.
- **Way out.** Each blocking state offers close, cancel, back or retry. Cancel
  leaves no partial saved data. Repeated activation while pending runs the action
  once. **Try again** reruns loaders and stays usable when the retry also fails.

## Record the result

Report each selected check once, in the PR's Evidence section or the review
reply, with the command or URL and one status:

- `passed`: it ran and proved the behavior.
- `failed`: it ran and exposed a defect.
- `blocked`: the environment prevented a meaningful run, such as a missing
  browser, credentials or provider access. Name the blocker.
- `skipped`: deliberately not run. Give the reason, for example that CI runs it.

A check that has not run yet, including pending CI, is not `passed`. Name what
remains unproven.
