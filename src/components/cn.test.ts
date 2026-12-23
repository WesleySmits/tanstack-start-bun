import { describe, expect, it } from 'vitest';

import { cn } from './cn';

describe('cn', () => {
  it('joins present classes in order', () => {
    expect(cn('root', false, undefined, 'active', null, '')).toBe('root active');
    expect(cn()).toBe('');
  });
});
