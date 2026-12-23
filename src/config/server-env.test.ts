import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { readServerEnv } from './server-env';

describe('server environment validation', () => {
  it('validates an explicit snapshot without changing it or retaining unrelated secrets', () => {
    const source = Object.freeze({ PORT: '3000', UNUSED_SECRET: 'private', BLANK: '' });
    const result = readServerEnv({ PORT: z.coerce.number().int().positive() }, source);
    expect(result.status).toBe('configured');
    if (result.status !== 'configured') {
      throw new Error('Expected valid configuration');
    }

    expect(result.env.PORT).toBe(3000);
    expect(JSON.stringify(result.env)).not.toContain('private');
    expect(source.BLANK).toBe('');
  });

  it('returns schema diagnostics without logging or exposing rejected values', () => {
    const result = readServerEnv(
      { API_KEY: z.string().min(20, { error: 'API_KEY must contain at least 20 characters' }) },
      { API_KEY: 'private-input' },
    );
    expect(result).toEqual({ status: 'invalid', problems: ['API_KEY must contain at least 20 characters'] });
    expect(JSON.stringify(result)).not.toContain('private-input');
  });
});
