import { describe, expect, it } from 'vitest';
import type { Request } from 'express';
import { clientIp, ipLimit } from './ip-limit';

const req = (ip: string, cf?: string) =>
  ({ ip, headers: cf ? { 'cf-connecting-ip': cf } : {} }) as unknown as Request;

describe('ipLimit', () => {
  it('uses the Cloudflare address when there is one, else the socket address', () => {
    expect(clientIp(req('10.0.0.1', '1.2.3.4'))).toBe('1.2.3.4');
    expect(clientIp(req('10.0.0.1'))).toBe('10.0.0.1');
  });

  it('answers 429 after the limit, for that address only', () => {
    const check = ipLimit(2, 60_000);
    check(req('x', '1.1.1.1'));
    check(req('x', '1.1.1.1'));
    expect(() => check(req('x', '1.1.1.1'))).toThrow('Too many attempts');
    expect(() => check(req('x', '2.2.2.2'))).not.toThrow();
  });
});
