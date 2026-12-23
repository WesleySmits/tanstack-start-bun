# Quality verification

Unit tests for `@wesley/quality`'s own custom rules live in `WesleySmits/quality`.
Consumer tests in `tests/quality/` prove that this repository's root configs,
hooks, tsconfig coverage, Fallow boundaries, CSS layers and generated components
match that contract. They run in `bun run test:node`, so CI runs all of them, and
`bun run check:local` runs those its changes reach.

## Local test selection

`scripts/test-selection.test.mjs` runs `scripts/test-local.mjs` in a temporary
Git repository. Stub `vitest` and `bun` executables record each call, so the
test checks the real Git queries.

| Change                                       | Vitest                              |
| -------------------------------------------- | ----------------------------------- |
| Docs only, or a file ignored by `.gitignore` | skipped                             |
| Committed, uncommitted or untracked `src`    | `related` with those files          |
| Rename or deletion, committed or staged      | every test                          |
| New path outside the known scopes            | every test                          |
| Base that cannot be resolved                 | none; the command fails with exit 1 |

Recording `node:test` files at mapped paths show which Node tests really run.

| Change                                                      | Node tests                                    |
| ----------------------------------------------------------- | --------------------------------------------- |
| Docs only                                                   | skipped                                       |
| Edited lintable file                                        | the suppression audit                         |
| New lintable file                                           | the suppression and config-coverage audits    |
| Global declaration added or removed, as in `src/router.tsx` | also the tests that lint with the root config |
| Mapped tooling input                                        | the tests that list it, in their own step     |
| Deletion, rename, shared toolchain or unmapped path         | `bun run test:node`                           |
| Test file without a map entry                               | that test, on every change                    |

Unit tests assert the map names every `test:node` file and existing inputs, and
that each test's relative imports, through helpers too, are in its entry. Files
a test reads at run time, such as configs and CLIs, are listed by hand. CI runs
`bun run check:full` without selection.

## Limitations

Check runtime file reads manually. A missing reader for a mapped path can skip
a relevant test. Vitest and tooling selection assume scripts run from the project
root. Verify preset parity in the upstream quality repository.
