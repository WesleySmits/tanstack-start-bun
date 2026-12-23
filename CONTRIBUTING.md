# Contributing

For changes to the template, fork the repository and clone your fork. Use **Use this template** only when starting an independent app.

1. Install Git and the Bun version in `.bun-version`.
2. Run `bun install --frozen-lockfile` and create a branch from the latest `main`.
3. Keep the default app usable without credentials. Add a regression test for behavior changes and follow the [quality contract](docs/quality.md).
4. Run `bun run check:local`. This compares changes with `origin/main`. For a different base, set `CHECK_BASE` to a fetched Git ref.
5. Use Conventional Commits, for example `fix: preserve the selected tab`. Open a pull request describing the problem, your change and the checks you ran.

For the full local suite, install Chromium with `bun --bun x --no-install playwright install chromium`, then run `bun run check:full`. CI also tests the optional AI setup and production container. See [verification](docs/verification.md) for changes to routes, auth or the UI.

Use synthetic data in fixtures and screenshots. Follow the [security policy](SECURITY.md) for sensitive reports.
