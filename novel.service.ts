import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ViewCounterService } from '../shared/view-counter.service';
import {
  CreateNovelChapterDto,
  CreateNovelDto,
  FindNovelQueryDto,
  UpdateNovelChapterDto,
  UpdateNovelDto,
} from './dto/novel.dto';

@Injectable()
export class NovelService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly viewCounter: ViewCounterService,
  ) {}

  async findAll(siteId: string, query: FindNovelQueryDto) {
    const where: Prisma.NovelWhereInput = {
      siteId,
      status: query.status,
      ...(query.genreSlug && {
        genres: { some: { genre: { slug: query.genreSlug } } },
      }),
      ...(query.search && {
        title: { contains: query.search, mode: 'insensitive' },
      }),
    };

    const items = await this.prisma.novel.findMany({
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
    const novel = await this.prisma.novel.findUnique({
      where: { siteId_slug: { siteId, slug } },
      include: {
        coverImage: true,
        genres: { include: { genre: true } },
        tags: { include: { tag: true } },
        // قائمة الفصول بدون المحتوى الكامل - النص الكامل يُجلب فقط
        // عند فتح فصل محدد، تفاديًا لتحميل روايات كاملة بصفحة واحدة
        chapters: {
          orderBy: { number: 'asc' },
          select: { id: true, number: true, title: true, wordCount: true, releaseDate: true },
        },
      },
    });

    if (!novel) {
      throw new NotFoundException(`No novel found with slug "${slug}" on this site`);
    }

    this.viewCounter.increment('novel', novel.id).catch(() => undefined);
    return novel;
  }

  async findChapter(siteId: string, novelSlug: string, chapterNumber: number) {
    const novel = await this.prisma.novel.findUnique({
      where: { siteId_slug: { siteId, slug: novelSlug } },
      select: { id: true },
    });

    if (!novel) {
      throw new NotFoundException(`No novel found with slug "${novelSlug}" on this site`);
    }

    const chapter = await this.prisma.novelChapter.findUnique({
      where: { novelId_number: { novelId: novel.id, number: chapterNumber } },
    });

    if (!chapter) {
      throw new NotFoundException(`Chapter ${chapterNumber} not found for this novel`);
    }

    this.viewCounter.increment('novel_chapter', chapter.id).catch(() => undefined);
    return chapter;
  }

  async create(siteId: string, dto: CreateNovelDto) {
    const existing = await this.prisma.novel.findUnique({
      where: { siteId_slug: { siteId, slug: dto.slug } },
    });
    if (existing) {
      throw new ConflictException(`A novel with slug "${dto.slug}" already exists on this site`);
    }

    return this.prisma.novel.create({
      data: {
        siteId,
        slug: dto.slug,
        title: dto.title,
        description: dto.description,
        status: dto.status,
        author: dto.author,
        releaseYear: dto.releaseYear,
      },
    });
  }

  async update(siteId: string, id: string, dto: UpdateNovelDto) {
    await this.assertBelongsToSite(siteId, id);

    return this.prisma.novel.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        author: dto.author,
        releaseYear: dto.releaseYear,
      },
    });
  }

  async remove(siteId: string, id: string) {
    await this.assertBelongsToSite(siteId, id);
    await this.prisma.novel.delete({ where: { id } });
  }

  /**
   * إدارة الفصول مفصولة عن الـ Ingestion module بالكامل — هذا
   * المسار يخدم محرري المحتوى داخل لوحة الإدارة (كتابة يدوية أو
   * لصق نص)، بينما الـ Ingestion يخدم شركاء الـ feed المرخّصين.
   * كلاهما يكتب لنفس الجدول، لكن بمسارات تحقق وصلاحيات منفصلة.
   */
  async createChapter(siteId: string, novelId: string, dto: CreateNovelChapterDto) {
    await this.assertBelongsToSite(siteId, novelId);

    const existing = await this.prisma.novelChapter.findUnique({
      where: { novelId_number: { novelId, number: dto.number } },
    });
    if (existing) {
      throw new ConflictException(`Chapter ${dto.number} already exists for this novel`);
    }

    return this.prisma.novelChapter.create({
      data: {
        novelId,
        number: dto.number,
        title: dto.title,
        content: dto.content,
        wordCount: this.countWords(dto.content),
      },
    });
  }

  async updateChapter(siteId: string, novelId: string, chapterId: string, dto: UpdateNovelChapterDto) {
    await this.assertBelongsToSite(siteId, novelId);
    await this.assertChapterBelongsToNovel(novelId, chapterId);

    return this.prisma.novelChapter.update({
      where: { id: chapterId },
      data: {
        title: dto.title,
        content: dto.content,
        wordCount: dto.content ? this.countWords(dto.content) : undefined,
      },
    });
  }

  private async assertBelongsToSite(siteId: string, novelId: string): Promise<void> {
    const novel = await this.prisma.novel.findUnique({
      where: { id: novelId },
      select: { siteId: true },
    });
    if (!novel || novel.siteId !== siteId) {
      throw new NotFoundException('Novel not found on this site');
    }
  }

  private async assertChapterBelongsToNovel(novelId: string, chapterId: string): Promise<void> {
    const chapter = await this.prisma.novelChapter.findUnique({
      where: { id: chapterId },
      select: { novelId: true },
    });
    if (!chapter || chapter.novelId !== novelId) {
      throw new NotFoundException('Chapter not found for this novel');
    }
  }

  private countWords(text: string): number {
    return text.split(/\s+/).filter(Boolean).length;
  }

  private resolveSort(sort: FindNovelQueryDto['sort']): Prisma.NovelOrderByWithRelationInput {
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
