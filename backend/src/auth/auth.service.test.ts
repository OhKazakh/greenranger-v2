import { afterEach, expect, it, vi } from 'vitest';

const send = vi.hoisted(() => vi.fn().mockResolvedValue({ error: null }));
vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));
import { AuthService } from './auth.service';

afterEach(() => vi.unstubAllEnvs());

it('sends at most 50 reset emails a day, with the same answer after that', async () => {
  vi.stubEnv('RESEND_API_KEY', 'test');
  vi.stubEnv('FRONTEND_URL', 'http://localhost:3000');
  const prisma = {
    user: {
      findUnique: vi.fn(({ where }: { where: { email: string } }) =>
        Promise.resolve({ id: where.email, email: where.email, name: 'x' }),
      ),
    },
    passwordResetToken: { updateMany: vi.fn(), create: vi.fn() },
  };
  const auth = new AuthService(prisma as never, {} as never);

  const answers = new Set<string>();
  for (let i = 0; i < 52; i++) {
    answers.add((await auth.forgotPassword(`u${i}@example.com`)).message);
  }
  expect(send).toHaveBeenCalledTimes(50);
  expect(answers.size).toBe(1);
});
