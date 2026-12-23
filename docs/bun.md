# Bun runtime and package manager

Bun 1.5.0 (`.bun-version`) is the package manager, script runner, runner for the
tooling tests and production runtime. Node is not required: every check below
passed with no `node` on `PATH`. TypeScript 7 stays the required compiler and
every quality gate is unchanged.

## How the pieces fit

| Concern            | Setup                                                                                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Install            | `bun install --frozen-lockfile` with `bun.lock`. `trustedDependencies` replaces pnpm's `allowBuilds`.                                                                 |
| Supply-chain delay | `bunfig.toml` `[install] minimumReleaseAge = 86400`, like pnpm's default one-day delay.                                                                               |
| Tool runtime       | `bunfig.toml` `[run] bun = true`: `bun run` starts Node-shebang CLIs on Bun. It does not cover `bun x`, so hooks and CI call `bun --bun x --no-install <tool>`.       |
| Server             | Nitro `preset: 'bun'` (`Bun.serve`) in `vite.config.ts`; `bun .output/server/index.mjs` runs it. `src/config/idleTimeout.ts` raises Bun's 10 s idle timeout to 120 s. |
| Tooling tests      | `test:node` runs the `node:test` suites with `bun test --parallel=2`, then the generation test alone. `test:local` parses the same `bun test` steps.                  |
| Container          | `oven/bun:1.5.0-slim` build and runtime stages, non-root `bun` user, only `.output` in `/app`.                                                                        |
| CI                 | `oven-sh/setup-bun` with `.bun-version`; no `setup-node` or Corepack.                                                                                                 |

## Repeat this migration in another TanStack Start project

1. Work on a branch from a verified `origin/main`; measure first (see Evidence).
2. Set `"packageManager": "bun@1.5.0"`, `"engines": { "bun": ">=1.5.0 <1.6.0" }`,
   move pnpm `allowBuilds` to `trustedDependencies` and `patchedDependencies` into
   `package.json`. Write `.bun-version` and `bunfig.toml` as in this repository.
3. Run `bun install` while `pnpm-lock.yaml` still exists: Bun migrates the lockfile
   with the same resolved versions. Compare the package sets before deleting
   `pnpm-lock.yaml` and `pnpm-workspace.yaml` (this template: 865 of 865 identical).
4. GitHub dependencies (`github:owner/repo#tag`): the migrated entry keeps pnpm's
   integrity, which Bun rejects (`IntegrityCheckFailed`). Do not drop the line and
   reinstall, which re-resolves the whole tree. Resolve the package once in a
   scratch install, copy only its `bun.lock` line into the migrated lockfile, then
   prove it with `bun pm cache rm`, `rm -rf node_modules` and `bun install --frozen-lockfile`.
5. Replace `pnpm <script>` with `bun run <script>`, `pnpm exec <tool>` with
   `bun --bun x --no-install <tool>` and `node <file>` with `bun <file>`. Note that
   `bun test` is the test runner and `bun run test` the script.
6. Convert `node --test` to `bun test`; Bun runs `node:test` files. Give it an
   explicit `--timeout`, since Bun's default per-test limit is 5 s.
7. Pin Nitro's preset (`bun`, or `node-server` when code needs Node's raw socket
   API), run `vite build` through Bun and start the server with `bun`.
8. Update the Dockerfile, CI, Lefthook, Playwright `webServer` commands, generated
   instructions and docs; then run the validation list below.

## Validation

`bun install --frozen-lockfile`, `bun run check:local`, `bun run check:full`
(static checks, ESLint, Vitest, tooling tests, builds, Storybook, Playwright,
smoke), `bun run verify:ai-setup`, the CI container checks (`docker buildx build`,
smoke on ports 3000 and 8080, non-root user, `/app` holds only `.output`) and
`git diff --check`. The checks ran with `PATH` stripped of Node.

## Evidence (2026-12-21, Apple Silicon, 12 cores, macOS)

Same machine and workload before (Node 26.15.1, pnpm 12.15.0, `origin/main`) and
after. Single runs, so treat small differences as noise.

| Measure                                               | Node + pnpm          | Bun 1.5.0            |
| ----------------------------------------------------- | -------------------- | -------------------- |
| Frozen install, warm cache, no `node_modules`         | 3.2 s                | 1.2–1.3 s            |
| `build` (after one warm-up, 3 runs, final tree)       | 1.62 / 1.85 / 1.67 s | 1.02 / 1.04 / 1.08 s |
| Server idle RSS (20 × `GET /`, then 10 s idle)        | 100 MiB (3 runs)     | 84–90 MiB (9 runs)   |
| Container memory, same workload (`docker stats`)      | 62–64 MiB¹           | 42–43 MiB (6 runs)   |
| `check:full` after a fresh `node_modules`             | 71.0 s               | 37.6 s²              |
| `verify:ai-setup`                                     | 73.6 s               | 33.8 s²              |
| Docker build, `--no-cache` (install is network-bound) | 144 s                | 82 s²                |
| Runtime image size                                    | 85 MB                | 116 MB               |

¹ One of six runs read 122.5 MiB. ² Final run; earlier runs during the migration
took 34–46 s, 48 s and 112 s. Test counts were identical before and after:
121 Vitest, 84 tooling, 42 Playwright and 3 smoke-CLI tests.

## Limitations and exceptions

- The `oven/bun` slim runtime image is about 30 MB larger than `node:bookworm-slim`.
- `bun x` ignores `[run] bun = true`; without `--bun` it picks Node when installed.
- Playwright matches `*.spec.ts` only: under Bun, loading a `node:test` file outside
  `bun test` throws, which Node tolerated.
- The menu keyboard spec waited only for the menu, not for focus inside it; it
  failed 4 of 20 runs on Node and 11 of 20 on Bun. It now waits for the first item's
  focus and passed 20 of 20 on both.
- Without Node, nested Node-shebang CLIs find `node` only
  through the shim `bun run` puts first on `PATH`. Start the tooling tests through
  `bun run test:node`, `test:local` or `check:*`, not a bare `bun test`.
- Concurrent recursive `rm` calls on the same folder can fail with `EPERM` on Bun,
  where Node ignored the race; the component-generation test removes each folder once.
- Install lifecycle scripts, such as `prepare` (`lefthook install`), are not covered
  by `[run]` and may use Node when it is installed; they only install Git hooks.
- `packages/compiler-experiment` (optional `tsc-rs`) has its own `bun.lock` and
  trusts `tsc-rs` for its binary download.
