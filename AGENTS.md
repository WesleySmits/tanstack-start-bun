# Working in this template

- Keep new integrations opt-in. The default app must run without credentials. Leave organization requirements and custom auth flows to downstream apps.
- Loaders also run in the browser. Put secrets and database access behind server functions. Authorize protected calls on the server, even when a route guard exists. Preserve CSRF protection.
- Use Bun for scripts and tools. Add AI through [the setup recipe](docs/recipes/ai.md). Avoid suppressions and casts that hide failures.
- Test behavior changes. When a tooling test reads new files, update its inputs in `scripts/test-selection.mjs`.
- Run `bun run check:local` before review. Use [targeted checks](docs/verification.md) for affected flows. Leave the full suite to CI unless local reproduction or explicit verification requires it.
