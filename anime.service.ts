import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ContentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ViewCounterService } from '../shared/view-counter.service';
import { CreateAnimeDto, FindAnimeQueryDto, UpdateAnimeDto } from './dto/anime.dto';

@Injectable()
export class AnimeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly viewCounter: ViewCounterService,
  ) {}

  /**
   * قائمة الأنميات ضمن موقع واحد، بترقيم cursor-based (أسرع من
   * OFFSET على جداول كبيرة) مع فلاتر اختيارية للحالة/السنة/التصنيف
   * والبحث النصي البسيط على العنوان.
   */
  async findAll(siteId: string, query: FindAnimeQueryDto) {
    const where: Prisma.AnimeWhereInput = {
      siteId,
      status: query.status,
      releaseYear: query.releaseYear,
      ...(query.genreSlug && {
        genres: { some: { genre: { slug: query.genreSlug } } },
      }),
      ...(query.search && {
        title: { contains: query.search, mode: 'insensitive' },
      }),
    };

    const orderBy = this.resolveSort(query.sort);

    const items = await this.prisma.anime.findMany({
      where,
      orderBy,
      take: query.take ?? 20,
      ...(query.cursor && {
        cursor: { id: query.cursor },
        skip: 1, // يتخطى العنصر المستخدم كـ cursor نفسه
      }),
      include: {
        coverImage: true,
        genres: { include: { genre: true } },
      },
    });

    const nextCursor = items.length === (query.take ?? 20) ? items[items.length - 1].id : null;

    return { items, nextCursor };
  }

  async findBySlug(siteId: string, slug: string) {
    const anime = await this.prisma.anime.findUnique({
      where: { siteId_slug: { siteId, slug } },
      include: {
        coverImage: true,
        bannerImage: true,
        genres: { include: { genre: true } },
        tags: { include: { tag: true } },
        episodes: {
          orderBy: { number: 'asc' },
          select: {
            id: true,
            number: true,
            title: true,
            thumbnail: true,
            durationSeconds: true,
            releaseDate: true,
          },
        },
      },
    });

    if (!anime) {
      throw new NotFoundException(`No anime found with slug "${slug}" on this site`);
    }

    // عدّاد المشاهدات يُزاد بشكل غير متزامن عبر Redis، لا ينتظر
    // الاستجابة ولا يُفشل الطلب لو تعذّر — مشاهدة صفحة لا يجب أن
    // تفشل بسبب مشكلة في عدّاد إحصائي.
    this.viewCounter.increment('anime', anime.id).catch(() => undefined);

    return anime;
  }

  /** يجلب حلقة واحدة مع كل سيرفرات التشغيل والترجمات الخاصة بها. */
  async findEpisode(siteId: string, animeSlug: string, episodeNumber: number) {
    const anime = await this.prisma.anime.findUnique({
      where: { siteId_slug: { siteId, slug: animeSlug } },
      select: { id: true },
    });

    if (!anime) {
      throw new NotFoundException(`No anime found with slug "${animeSlug}" on this site`);
    }

    const episode = await this.prisma.episode.findUnique({
      where: { animeId_number: { animeId: anime.id, number: episodeNumber } },
      include: {
        servers: { where: { isActive: true }, orderBy: { priority: 'asc' } },
        subtitles: true,
      },
    });

    if (!episode) {
      throw new NotFoundException(`Episode ${episodeNumber} not found for this anime`);
    }

    this.viewCounter.increment('episode', episode.id).catch(() => undefined);

    return episode;
  }

  async create(siteId: string, dto: CreateAnimeDto) {
    const existing = await this.prisma.anime.findUnique({
      where: { siteId_slug: { siteId, slug: dto.slug } },
    });
    if (existing) {
      throw new ConflictException(`An anime with slug "${dto.slug}" already exists on this site`);
    }

    return this.prisma.anime.create({
      data: {
        siteId,
        slug: dto.slug,
        title: dto.title,
        description: dto.description,
        status: dto.status,
        releaseYear: dto.releaseYear,
        studio: dto.studio,
      },
    });
  }

  async update(siteId: string, id: string, dto: UpdateAnimeDto) {
    await this.assertBelongsToSite(siteId, id);

    return this.prisma.anime.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        releaseYear: dto.releaseYear,
        studio: dto.studio,
      },
    });
  }

  async remove(siteId: string, id: string) {
    await this.assertBelongsToSite(siteId, id);
    await this.prisma.anime.delete({ where: { id } });
  }

  /**
   * تحقق إجباري قبل أي تعديل/حذف: السجل موجود وينتمي فعليًا لموقع
   * الطلب الحالي. بدون هذا، مستخدم بصلاحية EDITOR على الموقع A
   * يمكنه نظريًا تعديل anime.id يخص الموقع B لو خمّن الـ id الصحيح.
   */
  private async assertBelongsToSite(siteId: string, animeId: string): Promise<void> {
    const anime = await this.prisma.anime.findUnique({
      where: { id: animeId },
      select: { siteId: true },
    });
    if (!anime || anime.siteId !== siteId) {
      throw new NotFoundException('Anime not found on this site');
    }
  }

  private resolveSort(sort: FindAnimeQueryDto['sort']): Prisma.AnimeOrderByWithRelationInput {
    switch (sort) {
      case 'popular':
        return { viewCount: 'desc' };
      case 'rating':
        return { avgRating: 'desc' };
      case 'title':
        return { title: 'asc' };
      case 'newest':
      default:
        return { createdAt: 'desc' };
    }
  }
}
