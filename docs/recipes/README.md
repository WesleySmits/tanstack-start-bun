# Project recipes

Start with the template, then apply only the recipes the project needs.

| Recipe                                | Template state                        | Use it when                                                |
| ------------------------------------- | ------------------------------------- | ---------------------------------------------------------- |
| [Runtime environment](environment.md) | Included, with T3 Env and Zod         | Adding or changing integration configuration               |
| [Clerk](clerk.md)                     | Included, disabled without valid keys | Protected server functions need a user session             |
| [PostgreSQL and Drizzle](database.md) | Optional instructions                 | The project needs relational persistence                   |
| [TanStack AI](ai.md)                  | Optional, added by `bun run setup:ai` | Server code needs text, structured output or transcription |

Keep one PR per added integration. Declare the configuration states and observable
results first, then run the recipe's checks and the project's normal quality gate.
Use fake values for configuration tests and a disposable database for persistence
tests. Provider authentication and production changes require separate approval.

Before adding TanStack Query, identify a flow that needs caching and decide
who owns cache keys, invalidation and isolation between SSR requests.
