import { parsePublishableKey } from '@clerk/shared/keys';
import { z } from 'zod';

import { readServerEnv } from '../config/server-env';

type Env = Readonly<Record<string, string | undefined>>;

export type ClerkConfig =
  { status: 'missing' } | { status: 'invalid'; problems: string[] } | { status: 'configured'; publishableKey: string };

export function readClerkConfig(env: Env): ClerkConfig {
  const primaryKey = readEnv(env, 'CLERK_PUBLISHABLE_KEY');
  const viteKey = readEnv(env, 'VITE_CLERK_PUBLISHABLE_KEY');
  const publishableKey = primaryKey ?? viteKey;
  const secretKey = readEnv(env, 'CLERK_SECRET_KEY');
  if (!publishableKey && !secretKey) {
    return { status: 'missing' };
  }

  const config = readServerEnv(schema, { CLERK_PUBLISHABLE_KEY: publishableKey, CLERK_SECRET_KEY: secretKey });
  if (config.status === 'invalid') {
    return config;
  }

  const problems: string[] = [];
  if (primaryKey && viteKey && primaryKey !== viteKey) {
    problems.push('CLERK_PUBLISHABLE_KEY and VITE_CLERK_PUBLISHABLE_KEY disagree');
  }

  if (config.env.CLERK_PUBLISHABLE_KEY.split('_')[1] !== config.env.CLERK_SECRET_KEY.split('_')[1]) {
    problems.push('Clerk publishable and secret keys mix test and live environments');
  }

  return problems.length
    ? { status: 'invalid', problems }
    : { status: 'configured', publishableKey: config.env.CLERK_PUBLISHABLE_KEY };
}

function readEnv(env: Env, name: string): string | undefined {
  const value = env[name];

  return value?.trim() ? value : undefined;
}

const schema = {
  CLERK_PUBLISHABLE_KEY: z.string({ error: 'A valid CLERK_PUBLISHABLE_KEY is required' }).refine(parsePublishableKey, {
    error: 'A valid CLERK_PUBLISHABLE_KEY is required',
  }),
  CLERK_SECRET_KEY: z.string({ error: 'A valid CLERK_SECRET_KEY is required' }).regex(/^sk_(test|live)_\S+$/, {
    error: 'A valid CLERK_SECRET_KEY is required',
  }),
};
