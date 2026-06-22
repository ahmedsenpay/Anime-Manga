import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ContentResolverService } from './utils/content-resolver.service';
import { ContentRefDto } from './dto/community.dto';

@Injectable()
export class BookmarkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentResolver: ContentResolverService,
  ) {}

  /**
   * Toggle بسيط: لو المفضلة موجودة تُحذف، لو مو موجودة تُنشأ.
   * يعتمد على @@unique([userId, animeId/mangaId/novelId]) بالـ
   * schema، لذا لا حاجة لقفل (lock) صريح — Postgres يضمن عدم
   * التكرار حتى لو وصل طلبان متزامنان.
   */
  async toggle(userId: string, siteId: string, dto: ContentRefDto): Promise<{ bookmarked: boolean }> {
    const ref = await this.contentResolver.resolve(siteId, dto.contentType, dto.contentId);

    const uniqueWhere = this.buildUniqueWhere(userId, ref);
    const existing = await this.prisma.bookmark.findFirst({ where: uniqueWhere });

    if (existing) {
      await this.prisma.bookmark.delete({ where: { id: existing.id } });
      return { bookmarked: false };
    }

    await this.prisma.bookmark.create({
      data: { userId, ...ref },
    });
    return { bookmarked: true };
  }

  async findAllForUser(userId: string, contentType?: Prisma.BookmarkWhereInput['contentType']) {
    return this.prisma.bookmark.findMany({
      where: { userId, contentType },
      orderBy: { createdAt: 'desc' },
      include: {
        anime: { select: { id: true, slug: true, title: true, coverImage: true } },
        manga: { select: { id: true, slug: true, title: true, coverImage: true } },
        novel: { select: { id: true, slug: true, title: true, coverImage: true } },
      },
    });
  }

  private buildUniqueWhere(userId: string, ref: { animeId?: string; mangaId?: string; novelId?: string }) {
    if (ref.animeId) return { userId, animeId: ref.animeId };
    if (ref.mangaId) return { userId, mangaId: ref.mangaId };
    return { userId, novelId: ref.novelId };
  }
}
