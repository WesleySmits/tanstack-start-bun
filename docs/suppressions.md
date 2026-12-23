# Suppressions

Fix the underlying problem first. When a rule cannot model a legitimate case,
identify the exact rule, explain the constraint and limit the exception to the
smallest scope. Review whether that constraint still holds.

Use the diagnostic from Bun lint. ESLint directives do not suppress Bun lint
rules. For a deliberate type error in a negative test, prefer a documented
`@ts-expect-error` so TypeScript reports when the error disappears.

The [suppression audit](../tests/quality/suppression.test.ts) checks directives
that can hide themselves from normal lint. Review config overrides and ignored
paths separately. CSS exceptions require a reason and a path-scoped override in
`stylelint.config.js`. See [CSS ownership](quality.md#css).
