# TanStack AI

Optional server-side AI with [TanStack AI](https://tanstack.com/ai). The template
contains only this recipe and its setup tooling: no TanStack AI packages, no
`src/ai` code, no AI variables and no provider calls.

## Choose capabilities

Run the setup at project start or at any later point:

```sh
bun run setup:ai
```

The terminal asks for capabilities and providers, shows the plan and asks before
writing. Agents and scripts pass flags instead; flag runs never prompt:

```sh
bun run setup:ai --none
bun run setup:ai --text openai,mistral --transcription openai
bun run setup:ai --text mistral --dry-run
```

| Capability                 | Providers          | Server module                    |
| -------------------------- | ------------------ | -------------------------------- |
| Text and structured output | `openai`,`mistral` | `src/ai/text.server.ts`          |
| Transcription              | `openai`           | `src/ai/transcription.server.ts` |

TanStack's Mistral adapter supports text and structured output but not
transcription, so setup does not offer Mistral for transcription. `--none`, or
an empty answer to the first question, changes nothing.

## What setup adds

For the chosen capabilities only:

- `src/ai/AiError.ts`, `config.ts` and `deadline.ts`, with their tests.
- Per capability, `<capability>-providers.ts` and `<capability>.server.ts`.
  Text also gets `text.test.ts`, a contract test with TanStack's fake model.
- Exact pins of `@tanstack/ai` and the chosen adapters (`@tanstack/ai-openai`,
  `@tanstack/ai-mistral`), followed by `bun install` to update the lockfile.
  `--no-install` skips the install.
- Empty placeholders in `.env.example`.

Setup never adds `@tanstack/ai-react` or other client packages, routes, pages,
login flows, storage or background workers. It does not ask for keys.

Setup plans every change before it writes. It creates missing files and keeps
identical ones. An existing file with other content is a conflict: setup lists
it and writes nothing. A provider table that setup generated and nobody edited
is extended when you add a provider later; an edited table is a conflict.
Existing dependencies and variables are kept, never duplicated or rewritten.
The same command run twice changes nothing. If a write fails, setup restores
the files it changed.

`src/ai/**` belongs to the application zone in the shared Fallow config, and
`src/ai/*.server.ts` are Fallow entries, so modules that no server function
imports yet still pass `bun run fallow`.

## Configuration

Set these in the server's runtime environment. Keys are server-only; never
give them a `VITE_` prefix.

| Variable                                              | Value                                                                                 |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `AI_TEXT_PROVIDER`                                    | A provider in `src/ai/text-providers.ts`. Empty disables text.                        |
| `AI_TEXT_MODEL`                                       | A model the provider's adapter lists, such as `gpt-5-mini` or `mistral-small-latest`. |
| `AI_TRANSCRIPTION_PROVIDER`, `AI_TRANSCRIPTION_MODEL` | The same for transcription, such as `openai` and `gpt-4o-mini-transcribe`.            |
| `OPENAI_API_KEY`, `MISTRAL_API_KEY`                   | The key of each configured provider.                                                  |

Each capability follows the [environment recipe](environment.md)'s three
states. With an empty provider it is `missing` and calls reject with
`AiError` reason `disabled`. An unknown provider, an unlisted model or a
missing key makes it `invalid`: the server logs one warning naming the
variables, never their values, and calls reject with `invalid-config`. The
model list comes from the installed adapter, so the same list types the code
and validates the runtime value.

Configuration is read on the first call and cached for the server process;
restart to change it. Build and start need no key. Public pages keep working
and AI calls fail closed.

## Call it from a server function

```ts
import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';

import { extractStructured } from '../ai/text.server';
import { authMiddleware } from '../auth/server';

const invoice = z.object({ customer: z.string(), total: z.number() });

export const readInvoice = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ text: z.string().max(20_000) }))
  .handler(({ data }) =>
    extractStructured({ schema: invoice, input: data.text, signal: getRequest().signal, timeoutMs: 30_000 }),
  );
```

The result is validated against the schema and typed from it. `transcribe`
takes `audio` (a `File`, `Blob`, `ArrayBuffer` or base64 string) and an
optional `language`. Authorize the caller before either call costs money.

Every call rejects with an `AiError` whose `reason` is one of:

| Reason           | Meaning                                                           |
| ---------------- | ----------------------------------------------------------------- |
| `disabled`       | The capability has no provider.                                   |
| `invalid-config` | The configuration is invalid; the server log names the variables. |
| `timeout`        | The deadline passed. The provider request is aborted.             |
| `aborted`        | The caller's `signal` aborted.                                    |
| `request-failed` | The provider failed or the output did not match the schema.       |

The provider error stays in `cause` for server logs. Do not return it to the
browser; the template's error serialization already replaces thrown errors
with a generic message.

`timeoutMs` (default 60 seconds) bounds the whole call and the provider
client's request timeout. There is no automatic retry and no fallback to
another provider: OpenAI's SDK retries are disabled with `maxRetries: 0`, and
Mistral's SDK does not retry by default. A failing call sends one request and
rejects once. Add a retry or fallback in your own flow only when it needs one.

For tests, `extractWith` and `transcribeWith` take an adapter factory. The
generated `text.test.ts` uses `fakeText()` from `@tanstack/ai/testing`; it
proves the wiring offline, not model quality.

## Add or remove later

Run `bun run setup:ai` again with the new capability or provider. To add a provider
to an edited table, do what setup does: add the adapter's exact version, add a
`defineProvider(keyName, MODELS, factory)` entry that disables SDK retries and
passes `timeoutMs` to the client, and add the key to `.env.example`.

To remove AI, delete `src/ai`, the TanStack AI dependencies and the AI
variables, then run `bun install`.

## Ownership

Generated files are project code as soon as they are written. They do not
change when the template changes, and nothing syncs them. To adopt a later
template version, compare the project with `scripts/ai-templates/` and
`scripts/ai-catalog.mjs` and port the changes by hand. The pins in
`scripts/ai-catalog.mjs` are the versions this template verified; upgrade a
project's TanStack AI packages together and rerun its checks.

## Verification

- `scripts/ai-setup.test.mjs`, part of `bun run test:node`, checks offline
  against a fixed AI-free fixture that choosing nothing writes nothing. It also
  covers one capability, a repeated run, a later addition, an edited-file
  conflict, write rollback and flag validation.
- `bun run verify:ai-setup` checks that the checkout ships no TanStack AI package,
  then scaffolds every provider in a disposable copy. It installs, then runs
  typecheck, the Node tooling suite, Bun lint, Bun fmt, Fallow, the generated
  tests and a production build without keys. It then calls both capabilities
  over HTTP: disabled, invalid configuration, a local stand-in for OpenAI that
  fails (one request per call) and one that never answers (deadline). It needs
  registry access for the install, but no provider key and no provider
  traffic. CI runs it. In a project that already depends on `@tanstack/ai` it
  reports a skip, because the project's own checks cover its AI code.
- In a project, run `bun run check:local`. A real provider call needs an
  authorized key and costs money; without one, report it as blocked.
