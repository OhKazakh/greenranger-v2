import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLocationDto } from './dto/create-location.dto';
import { UpdateLocationDto } from './dto/update-location.dto';
import { SuggestLocationDto } from './dto/suggest-location.dto';

@Injectable()
export class LocationsService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters?: { category?: string; materials?: string[] }) {
    return this.prisma.location.findMany({
      where: {
        verified: true,
        ...((filters?.category === 'hub' || filters?.category === 'kiosk') && {
          category: filters.category,
        }),
        ...(filters?.materials?.length && {
          materials: { hasSome: filters.materials },
        }),
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findBySlug(slug: string) {
    const loc = await this.prisma.location.findUnique({ where: { slug } });
    if (!loc || !loc.verified) throw new NotFoundException('Location not found');
    return loc;
  }

  async create(dto: CreateLocationDto, submittedById?: string) {
    return this.prisma.location.create({
      data: {
        ...dto,
        photos: dto.photos ?? [],
        ...(submittedById && { submittedById }),
      },
    });
  }

  async findAllAdmin() {
    return this.prisma.location.findMany({
      orderBy: [{ verified: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async setVerified(id: string, verified: boolean) {
    const loc = await this.prisma.location.findUnique({ where: { id } });
    if (!loc) throw new NotFoundException('Location not found');
    return this.prisma.location.update({ where: { id }, data: { verified } });
  }

  async update(id: string, dto: UpdateLocationDto) {
    const loc = await this.prisma.location.findUnique({ where: { id } });
    if (!loc) throw new NotFoundException('Location not found');
    return this.prisma.location.update({
      where: { id },
      data: { ...(dto as any) },
    });
  }

  async remove(id: string) {
    const loc = await this.prisma.location.findUnique({ where: { id } });
    if (!loc) throw new NotFoundException('Location not found');
    // Delete related reviews first to avoid FK constraint error
    // One transaction, so a failed delete doesn't leave the point without its reviews.
    const [, deleted] = await this.prisma.$transaction([
      this.prisma.review.deleteMany({ where: { locationId: id } }),
      this.prisma.location.delete({ where: { id } }),
    ]);
    return deleted;
  }

  async suggest(dto: SuggestLocationDto, submittedById?: string) {
    // Generate a unique slug from the name
    const base = dto.name
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, '') // any alphabet, Kazakh included
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 40);
    // "seoul-" is the prefix of the built-in Seoul points; a user point must not look like one.
    const slug = `p-${base}-${Date.now()}`;

    return this.prisma.location.create({
      data: {
        slug,
        category: 'kiosk', // default; admin can change later
        verified: false,
        // Same value in all 3 languages — admin reviews and translates later
        nameRu: dto.name,
        nameEn: dto.name,
        nameKk: dto.name,
        descriptionRu: dto.description,
        descriptionEn: dto.description,
        descriptionKk: dto.description,
        addressRu: dto.address,
        addressEn: dto.address,
        addressKk: dto.address,
        lat: dto.lat,
        lng: dto.lng,
        materials: dto.materials,
        phone: dto.phone ?? null,
        website: dto.website ?? null,
        photos: [],
        ...(submittedById && { submittedById }),
      },
    });
  }
}
