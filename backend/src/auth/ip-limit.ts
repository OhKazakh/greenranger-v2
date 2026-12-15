import { HttpException, HttpStatus } from '@nestjs/common';
import type { Request } from 'express';
import { AttemptLimiter } from './attempt-limiter';

// Cloudflare sits in front of the API and sets this header to the real visitor address.
// shortcut: someone who reaches the Render address directly can forge the header and skip
// the per-IP limit; the per-email limits still apply. Close that with Cloudflare-only origin access.
export function clientIp(req: Request): string {
  const cf = req.headers['cf-connecting-ip'];
  return (Array.isArray(cf) ? cf[0] : cf) || req.ip || 'unknown';
}

// One limit per address. Throws 429 once the address has used up its attempts for the window.
export function ipLimit(max: number, windowMs: number) {
  const limiter = new AttemptLimiter(max, windowMs);
  return (req: Request) => {
    if (!limiter.allow(clientIp(req))) {
      throw new HttpException(
        'Too many attempts, try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  };
}
