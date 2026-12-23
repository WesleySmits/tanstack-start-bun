import { createEnv, type StandardSchemaDictionary } from '@t3-oss/env-core';

import { EnvValidationError } from './EnvValidationError';

type Env = Readonly<Record<string, string | undefined>>;

type EnvResult<TSchema extends StandardSchemaDictionary> =
  | { status: 'configured'; env: ReturnType<typeof createEnv<undefined, TSchema>> }
  | { status: 'invalid'; problems: string[] };

/** Validate a runtime snapshot. Schema messages must not contain input values. */
export function readServerEnv<TSchema extends StandardSchemaDictionary>(
  server: TSchema,
  source: Env,
): EnvResult<TSchema> {
  try {
    const env = createEnv<undefined, TSchema>({
      server,
      runtimeEnv: { ...source },
      isServer: true,
      onValidationError: (issues) => {
        throw new EnvValidationError(issues.map((issue) => issue.message));
      },
    });

    return { status: 'configured' as const, env };
  } catch (error) {
    if (error instanceof EnvValidationError) {
      return { status: 'invalid' as const, problems: error.problems };
    }

    throw error;
  }
}
