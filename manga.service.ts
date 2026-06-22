import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ViewCounterService } from '../shared/view-counter.service';
import { CreateMangaDto, FindMangaQueryDto, UpdateMangaDto } from './dto/manga.dto';

@Injectable()
export class MangaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly viewCounter: ViewCounterService,
  ) {}

  async findAll(siteId: string, query: FindMangaQueryDto) {
    const where: Prisma.MangaWhereInput = {
      siteId,
      status: query.status,
      ...(query.genreSlug && {
        genres: { some: { genre: { slug: query.genreSlug } } },
      }),
      ...(query.search && {
        title: { contains: query.search, mode: 'insensitive' },
      }),
    };

    const items = await this.prisma.manga.findMany({
      where,
      orderBy: this.resolveSort(query.sort),
      take: query.take ?? 20,
      ...(query.cursor && { cursor: { id: query.cursor }, skip: 1 }),
      include: {
        coverImage: true,
        genres: { include: { genre: true } },
      },
    });

    const nextCursor = items.length === (query.take ?? 20) ? items[items.length - 1].id : null;
    return { items, nextCursor };
  }

  async findBySlug(siteId: string, slug: string) {
    const manga = await this.prisma.manga.findUnique({
      where: { siteId_slug: { siteId, slug } },
      include: {
        coverImage: true,
        genres: { include: { genre: true } },
        tags: { include: { tag: true } },
        chapters: {
          orderBy: { number: 'asc' },
          select: { id: true, number: true, title: true, releaseDate: true },
        },
      },
    });

    if (!manga) {
      throw new NotFoundException(`No manga found with slug "${slug}" on this site`);
    }

    this.viewCounter.increment('manga', manga.id).catch(() => undefined);
    return manga;
  }

  /** يجلب فصلًا واحدًا مع كل صفحاته مُرتّبة بترتيب القراءة. */
  async findChapter(siteId: string, mangaSlug: string, chapterNumber: number) {
    const manga = await this.prisma.manga.findUnique({
      where: { siteId_slug: { siteId, slug: mangaSlug } },
      select: { id: true },
    });

    if (!manga) {
      throw new NotFoundException(`No manga found with slug "${mangaSlug}" on this site`);
    }

    const chapter = await this.prisma.mangaChapter.findUnique({
      where: { mangaId_number: { mangaId: manga.id, number: chapterNumber } },
      include: {
        pages: {
          orderBy: { pageNumber: 'asc' },
          include: { mediaAsset: { select: { url: true, width: true, height: true } } },
        },
      },
    });

    if (!chapter) {
      throw new NotFoundException(`Chapter ${chapterNumber} not found for this manga`);
    }

    this.viewCounter.increment('manga_chapter', chapter.id).catch(() => undefined);
    return chapter;
  }

  async create(siteId: string, dto: CreateMangaDto) {
    const existing = await this.prisma.manga.findUnique({
      where: { siteId_slug: { siteId, slug: dto.slug } },
    });
    if (existing) {
      throw new ConflictException(`A manga with slug "${dto.slug}" already exists on this site`);
    }

    return this.prisma.manga.create({
      data: {
        siteId,
        slug: dto.slug,
        title: dto.title,
        description: dto.description,
        status: dto.status,
        author: dto.author,
        artist: dto.artist,
        releaseYear: dto.releaseYear,
      },
    });
  }

  async update(siteId: string, id: string, dto: UpdateMangaDto) {
    await this.assertBelongsToSite(siteId, id);

    return this.prisma.manga.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        author: dto.author,
        artist: dto.artist,
        releaseYear: dto.releaseYear,
      },
    });
  }

  async remove(siteId: string, id: string) {
    await this.assertBelongsToSite(siteId, id);
    await this.prisma.manga.delete({ where: { id } });
  }

  private async assertBelongsToSite(siteId: string, mangaId: string): Promise<void> {
    const manga = await this.prisma.manga.findUnique({
      where: { id: mangaId },
      select: { siteId: true },
    });
    if (!manga || manga.siteId !== siteId) {
      throw new NotFoundException('Manga not found on this site');
    }
  }

  private resolveSort(sort: FindMangaQueryDto['sort']): Prisma.MangaOrderByWithRelationInput {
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
