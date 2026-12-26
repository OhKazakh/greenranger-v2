import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export const POINTS = { confirmation: 1, resolvedReport: 3, publishedPoint: 5 };

export type Badge = 'newcomer' | 'regular' | 'ranger';

export const badgeFor = (score: number): Badge =>
  score >= 50 ? 'ranger' : score >= 10 ? 'regular' : 'newcomer';

interface Counts {
  confirmations: number;
  resolvedReports: number;
  publishedPoints: number;
}

export const scoreOf = (c: Counts) =>
  c.confirmations * POINTS.confirmation +
  c.resolvedReports * POINTS.resolvedReport +
  c.publishedPoints * POINTS.publishedPoint;

// Only the first name is public.
export const firstName = (name: string) => name.trim().split(/\s+/)[0] || '?';

@Injectable()
export class BoardService {
  constructor(private prisma: PrismaService) {}

  private async countsByUser() {
    const [confirmations, reports, points] = await Promise.all([
      this.prisma.confirmation.groupBy({
        by: ['userId'],
        _count: { _all: true },
      }),
      // A report only counts once an admin has fixed something because of it.
      this.prisma.pointReport.groupBy({
        by: ['userId'],
        where: { status: 'RESOLVED' },
        _count: { _all: true },
      }),
      this.prisma.location.groupBy({
        by: ['submittedById'],
        where: { verified: true, submittedById: { not: null } },
        _count: { _all: true },
      }),
    ]);
    const byUser = new Map<string, Counts>();
    const entry = (id: string) => {
      let c = byUser.get(id);
      if (!c) byUser.set(id, (c = { confirmations: 0, resolvedReports: 0, publishedPoints: 0 }));
      return c;
    };
    confirmations.forEach((r) => (entry(r.userId).confirmations = r._count._all));
    reports.forEach((r) => (entry(r.userId).resolvedReports = r._count._all));
    points.forEach((r) => (entry(r.submittedById as string).publishedPoints = r._count._all));
    return byUser;
  }

  async top(limit = 10) {
    const counts = await this.countsByUser();
    const users = await this.prisma.user.findMany({
      where: { id: { in: [...counts.keys()] }, showOnBoard: true },
      select: { id: true, name: true },
    });
    return users
      .map((u) => {
        const c = counts.get(u.id)!;
        const score = scoreOf(c);
        return { name: firstName(u.name), score, badge: badgeFor(score), ...c };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      .slice(0, limit);
  }

  async mine(userId: string) {
    const c = (await this.countsByUser()).get(userId) ?? {
      confirmations: 0,
      resolvedReports: 0,
      publishedPoints: 0,
    };
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { showOnBoard: true },
    });
    const score = scoreOf(c);
    return { score, badge: badgeFor(score), showOnBoard: user?.showOnBoard ?? true, ...c };
  }

  async setVisible(userId: string, showOnBoard: boolean) {
    await this.prisma.user.update({ where: { id: userId }, data: { showOnBoard } });
    return { showOnBoard };
  }
}
