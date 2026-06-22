import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TrendingQueryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * يقرأ trendingScore المُخزَّن (محسوب مسبقًا بواسطة BullMQ
   * worker) — لا حساب حي هنا، فقط ترتيب وترقيم بسيط، سريع بفضل
   * فهرس @@index([siteId, trendingScore]).
   */
  async getTrendingAnime(siteId: string, take = 20) {
    return this.prisma.anime.findMany({
      where: { siteId },
      orderBy: { trendingScore: 'desc' },
      take,
      select: { id: true, slug: true, title: true, coverImage: true, avgRating: true, trendingScore: true },
    });
  }

  async getTrendingManga(siteId: string, take = 20) {
    return this.prisma.manga.findMany({
      where: { siteId },
      orderBy: { trendingScore: 'desc' },
      take,
      select: { id: true, slug: true, title: true, coverImage: true, avgRating: true, trendingScore: true },
    });
  }

  async getTrendingNovel(siteId: string, take = 20) {
    return this.prisma.novel.findMany({
      where: { siteId },
      orderBy: { trendingScore: 'desc' },
      take,
      select: { id: true, slug: true, title: true, coverImage: true, avgRating: true, trendingScore: true },
    });
  }

  /** ينتمي للموسم الحالي بناءً على releaseYear فقط (تبسيط — لا يوجد حقل "season" منفصل بالـ schema المعتمدة). */
  async getSeasonalAnime(siteId: string, year: number, take = 20) {
    return this.prisma.anime.findMany({
      where: { siteId, releaseYear: year },
      orderBy: { trendingScore: 'desc' },
      take,
      select: { id: true, slug: true, title: true, coverImage: true, avgRating: true },
    });
  }

  async getLatestEpisodes(siteId: string, take = 20) {
    return this.prisma.episode.findMany({
      where: { anime: { siteId } },
      orderBy: { releaseDate: 'desc' },
      take,
      select: {
        id: true,
        number: true,
        title: true,
        releaseDate: true,
        thumbnail: true,
        anime: { select: { id: true, slug: true, title: true } },
      },
    });
  }
}
