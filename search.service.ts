import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UnifiedSearchQueryDto } from './dto/search.dto';

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * بحث موحّد عبر anime/manga/novel بنفس الطلب. الاستعلامات
   * الثلاثة تُنفَّذ بالتوازي عبر Promise.all بدل التسلسل — كل
   * استعلام مستقل تمامًا عن الآخر فلا داعٍ لانتظارهم واحدًا تلو
   * الآخر.
   *
   * البحث هنا بسيط (ILIKE عبر Prisma's "contains" + "insensitive")
   * كافٍ لحجم بيانات متوسط. لو الفهرسة النصية أصبحت عنق زجاجة مع
   * نمو المحتوى، الخطوة التالية الطبيعية هي إضافة Postgres
   * full-text search (tsvector/GIN index) أو Meilisearch/Typesense
   * كطبقة بحث منفصلة — هذا تحسين مستقبلي وليس جزءًا من هذه المرحلة.
   */
  async search(siteId: string, query: UnifiedSearchQueryDto) {
    const take = query.take ?? 10;

    const [anime, manga, novel] = await Promise.all([
      this.prisma.anime.findMany({
        where: { siteId, title: { contains: query.q, mode: 'insensitive' } },
        take,
        orderBy: { trendingScore: 'desc' },
        select: { id: true, slug: true, title: true, coverImage: true, status: true, avgRating: true },
      }),
      this.prisma.manga.findMany({
        where: { siteId, title: { contains: query.q, mode: 'insensitive' } },
        take,
        orderBy: { trendingScore: 'desc' },
        select: { id: true, slug: true, title: true, coverImage: true, status: true, avgRating: true },
      }),
      this.prisma.novel.findMany({
        where: { siteId, title: { contains: query.q, mode: 'insensitive' } },
        take,
        orderBy: { trendingScore: 'desc' },
        select: { id: true, slug: true, title: true, coverImage: true, status: true, avgRating: true },
      }),
    ]);

    return {
      query: query.q,
      results: { anime, manga, novel },
      totalResults: anime.length + manga.length + novel.length,
    };
  }
}
