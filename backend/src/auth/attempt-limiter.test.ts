import { describe, expect, it } from 'vitest';
import { AttemptLimiter } from './attempt-limiter';

describe('AttemptLimiter', () => {
  it("blocks after the limit, per key, until the window ends or it's reset", () => {
    const limiter = new AttemptLimiter(2, 1000);
    expect([
      limiter.allow('a', 0),
      limiter.allow('a', 1),
      limiter.allow('a', 2),
    ]).toEqual([true, true, false]);
    expect(limiter.allow('b', 2)).toBe(true);
    expect(limiter.allow('a', 1000)).toBe(true);
    limiter.allow('a', 1001);
    limiter.reset('a');
    expect(limiter.allow('a', 1002)).toBe(true);
  });
});
