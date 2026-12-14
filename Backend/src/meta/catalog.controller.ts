import { Controller, Get } from '@nestjs/common';
import type { CatalogOutput } from '@workbridge/contracts';

import { Public } from '../common/guards.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * GET /catalog — seeded reference data (areas, skills, categories) needed by
 * onboarding forms and later job forms. Public: it is data, not user data.
 */
@Controller('catalog')
export class CatalogController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  async getCatalog(): Promise<{ data: CatalogOutput }> {
    const [areas, skills, categories] = await Promise.all([
      this.prisma.area.findMany({
        where: { active: true },
        orderBy: [{ city: 'asc' }, { sortOrder: 'asc' }],
      }),
      this.prisma.skill.findMany({
        where: { active: true },
        orderBy: { name: 'asc' },
        include: { category: true },
      }),
      this.prisma.jobCategory.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
    ]);

    return {
      data: {
        areas: areas.map((a) => ({
          publicId: a.publicId,
          city: a.city,
          name: a.name,
          nameTa: a.nameTa,
          // Prisma Decimal → number: the app measures distance from these.
          lat: a.lat === null ? null : Number(a.lat),
          lng: a.lng === null ? null : Number(a.lng),
        })),
        skills: skills.map((s) => ({
          publicId: s.publicId,
          code: s.code,
          name: s.name,
          categoryId: s.category?.publicId ?? null,
          categoryName: s.category?.name ?? null,
        })),
        categories: categories.map((c) => ({ publicId: c.publicId, code: c.code, name: c.name })),
      },
    };
  }
}
