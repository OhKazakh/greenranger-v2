import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReportDto } from './dto/create-report.dto';

// A point nobody has vouched for in this long is shown as unconfirmed.
export const STALE_AFTER_DAYS = 180;

export const isStale = (lastConfirmedAt: Date | null, now = new Date()) =>
  !lastConfirmedAt ||
  now.getTime() - lastConfirmedAt.getTime() > STALE_AFTER_DAYS * 86_400_000;

@Injectable()
export class TrustService {
  constructor(private prisma: PrismaService) {}

  // Points still waiting for review are not public, so neither is vouching for them.
  private async published(slug: string) {
    const location = await this.prisma.location.findUnique({ where: { slug } });
    if (!location?.verified) throw new NotFoundException('Location not found');
    return location;
  }

  async confirm(slug: string, userId: string) {
    const location = await this.published(slug);
    const now = new Date();
    await this.prisma.confirmation.upsert({
      where: { userId_locationId: { userId, locationId: location.id } },
      create: { userId, locationId: location.id, confirmedAt: now },
      update: { confirmedAt: now },
    });
    await this.prisma.location.update({
      where: { id: location.id },
      data: { lastConfirmedAt: now },
    });
    return { lastConfirmedAt: now };
  }

  async report(slug: string, userId: string, dto: CreateReportDto) {
    const location = await this.published(slug);
    // One open report of a kind per person and point: a second click is not a second report.
    const open = await this.prisma.pointReport.findFirst({
      where: {
        userId,
        locationId: location.id,
        kind: dto.kind,
        status: 'OPEN',
      },
    });
    if (open) throw new ConflictException('You have already reported this');
    return this.prisma.pointReport.create({
      data: {
        kind: dto.kind,
        note: dto.note,
        userId,
        locationId: location.id,
      },
    });
  }

  // Newest first, with the point so an admin can act on it without a second lookup.
  listOpen() {
    return this.prisma.pointReport.findMany({
      where: { status: 'OPEN' },
      orderBy: { createdAt: 'desc' },
      include: {
        location: { select: { id: true, slug: true, nameEn: true } },
        user: { select: { id: true, name: true } },
      },
    });
  }

  async resolve(id: string, status: 'RESOLVED' | 'DISMISSED') {
    const report = await this.prisma.pointReport.findUnique({ where: { id } });
    if (!report) throw new NotFoundException('Report not found');
    return this.prisma.pointReport.update({
      where: { id },
      data: { status, resolvedAt: new Date() },
    });
  }
}
