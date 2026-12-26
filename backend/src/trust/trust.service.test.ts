import { describe, expect, it, vi } from 'vitest';
import { isStale, STALE_AFTER_DAYS, TrustService } from './trust.service';

const service = (verified: boolean, extra: Record<string, unknown> = {}) => {
  const prisma = {
    location: {
      findUnique: vi.fn().mockResolvedValue({ id: 'l', verified }),
      update: vi.fn().mockResolvedValue({}),
    },
    confirmation: { upsert: vi.fn().mockResolvedValue({}) },
    pointReport: {
      findFirst: vi.fn().mockResolvedValue(null),
      findUnique: vi.fn().mockResolvedValue({ id: 'r' }),
      create: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
    },
    ...extra,
  };
  return { prisma, svc: new TrustService(prisma as never) };
};

describe('trust', () => {
  it('cannot confirm or report a point still waiting for review', async () => {
    const { svc } = service(false);
    await expect(svc.confirm('p', 'u')).rejects.toThrow('not found');
    await expect(svc.report('p', 'u', { kind: 'CLOSED' })).rejects.toThrow(
      'not found',
    );
  });

  it('confirming records the person and moves the point date', async () => {
    const { svc, prisma } = service(true);
    const { lastConfirmedAt } = await svc.confirm('p', 'u');
    expect(prisma.confirmation.upsert).toHaveBeenCalledOnce();
    expect(prisma.location.update).toHaveBeenCalledWith({
      where: { id: 'l' },
      data: { lastConfirmedAt },
    });
  });

  it('refuses the same open report twice', async () => {
    const { svc, prisma } = service(true);
    prisma.pointReport.findFirst.mockResolvedValue({ id: 'r' });
    await expect(svc.report('p', 'u', { kind: 'CLOSED' })).rejects.toThrow(
      'already reported',
    );
    expect(prisma.pointReport.create).not.toHaveBeenCalled();
  });

  it('resolving stamps the time and 404s for an unknown report', async () => {
    const { svc, prisma } = service(true);
    await svc.resolve('r', 'DISMISSED');
    expect(prisma.pointReport.update.mock.calls[0][0].data).toMatchObject({
      status: 'DISMISSED',
    });
    prisma.pointReport.findUnique.mockResolvedValue(null);
    await expect(svc.resolve('x', 'RESOLVED')).rejects.toThrow('not found');
  });

  it('calls a point stale once nobody has vouched for it for 180 days', () => {
    const now = new Date('2026-12-26');
    const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);
    expect(isStale(null, now)).toBe(true);
    expect(isStale(daysAgo(STALE_AFTER_DAYS - 1), now)).toBe(false);
    expect(isStale(daysAgo(STALE_AFTER_DAYS + 1), now)).toBe(true);
  });
});
