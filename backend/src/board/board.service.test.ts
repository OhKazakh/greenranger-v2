import { describe, expect, it, vi } from 'vitest';
import { badgeFor, BoardService, firstName, scoreOf } from './board.service';

const group = (rows: object[]) => vi.fn().mockResolvedValue(rows);

const service = (users: { id: string; name: string }[]) => {
  const prisma = {
    confirmation: {
      groupBy: group([
        { userId: 'a', _count: { _all: 12 } },
        { userId: 'b', _count: { _all: 2 } },
      ]),
    },
    pointReport: { groupBy: group([{ userId: 'b', _count: { _all: 1 } }]) },
    location: { groupBy: group([{ submittedById: 'b', _count: { _all: 1 } }]) },
    user: {
      findMany: vi.fn().mockResolvedValue(users),
      findUnique: vi.fn().mockResolvedValue({ showOnBoard: true }),
      update: vi.fn().mockResolvedValue({}),
    },
  };
  return { prisma, svc: new BoardService(prisma as never) };
};

describe('board', () => {
  it('scores confirmations, fixed reports and published points', () => {
    expect(scoreOf({ confirmations: 2, resolvedReports: 1, publishedPoints: 1 })).toBe(10);
  });

  it('gives a badge from the score', () => {
    expect([badgeFor(0), badgeFor(10), badgeFor(49), badgeFor(50)]).toEqual([
      'newcomer',
      'regular',
      'regular',
      'ranger',
    ]);
  });

  it('shows first names only, best first', async () => {
    const { svc } = service([
      { id: 'a', name: 'Aigerim Nurlanova' },
      { id: 'b', name: 'Bek' },
    ]);
    const top = await svc.top();
    expect(top.map((r) => [r.name, r.score])).toEqual([
      ['Aigerim', 12],
      ['Bek', 10],
    ]);
  });

  it('asks the database only for people who have not opted out', async () => {
    const { svc, prisma } = service([]);
    await svc.top();
    expect(prisma.user.findMany.mock.calls[0][0].where.showOnBoard).toBe(true);
  });

  it('copes with an empty or odd name', () => {
    expect(firstName('  ')).toBe('?');
    expect(firstName(' Dana  K ')).toBe('Dana');
  });
});
