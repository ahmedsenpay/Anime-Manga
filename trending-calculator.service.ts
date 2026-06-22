import { Injectable, Logger } from '@nestjs/common';
import { ContentType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const WEIGHTS = {
  views: 0.5,
  favorites: 0.2,
  completionRate: 0.2,
  recentActivity: 0.1,
};

const RECENT_ACTIVITY_WINDOW_DAYS = 7;

/**
 * يحسب trendingScore لكل قطعة محتوى ضمن موقع واحد، حسب الصيغة
 * المطلوبة: views (50%) + favorites (20%) + completion rate (20%)
 * + recent activity (10%).
 *
 * كل مكوّن نطاقه مختلف تمامًا (views بالآلاف، completion rate نسبة
 * 0-1)، فلا يصح جمعهم وزنيًا قبل التطبيع. التطبيع هنا هو min-max
 * scaling نسبةً لأعلى قيمة ضمن نفس الموقع لنفس نوع المحتوى — يجعل
 * كل مكوّن بنطاق 0-1 قبل الضرب بوزنه.
 */
@Injectable()
export class TrendingCalculatorService {
  private readonly logger = new Logger(TrendingCalculatorService.name);

  constructor(private readonly prisma: PrismaService) {}

  async recalculateForSite(siteId: string, contentType: ContentType): Promise<number> {
    const recentSince = new Date(Date.now() - RECENT_ACTIVITY_WINDOW_DAYS * 24 * 60 * 60 * 1000);

    switch (contentType) {
      case ContentType.ANIME:
        return this.recalculate(siteId, 'anime', recentSince, (id) =>
          this.prisma.watchHistory.count({ where: { animeId: id, updatedAt: { gte: recentSince } } }),
        );
      case ContentType.MANGA:
        return this.recalculate(siteId, 'manga', recentSince, (id) =>
          this.prisma.readHistory.count({ where: { mangaId: id, updatedAt: { gte: recentSince } } }),
        );
      case ContentType.NOVEL:
        return this.recalculate(siteId, 'novel', recentSince, (id) =>
          this.prisma.readHistory.count({ where: { novelId: id, updatedAt: { gte: recentSince } } }),
        );
      default: {
        const _exhaustive: never = contentType;
        throw new Error(`Unsupported contentType: ${_exhaustive}`);
      }
    }
  }

  private async recalculate(
    siteId: string,
    table: 'anime' | 'manga' | 'novel',
    recentSince: Date,
    countRecentActivity: (id: string) => Promise<number>,
  ): Promise<number> {
    const delegate = this.prisma[table] as any;

    const items: Array<{
      id: string;
      viewCount: bigint;
      favoriteCount: number;
      ratingCount: number;
      avgRating: number;
    }> = await delegate.findMany({
      where: { siteId },
      select: { id: true, viewCount: true, favoriteCount: true, ratingCount: true, avgRating: true },
    });

    if (items.length === 0) return 0;

    // أقصى قيمة لكل مقياس ضمن هذا الموقع/النوع، يُستخدم كمقام
    // للتطبيع. Math.max(1, ...) يمنع القسمة على صفر إذا كانت كل
    // القيم 0 (محتوى جديد بدون أي تفاعل بعد).
    const maxViews = Math.max(1, ...items.map((i) => Number(i.viewCount)));
    const maxFavorites = Math.max(1, ...items.map((i) => i.favoriteCount));

    // معدل الإكمال يُقرّب هنا بنسبة عدد التقييمات (proxy لانخراط
    // المستخدمين الكافي لإنهاء العمل وتقييمه) — تقدير عملي بدون
    // إضافة عمود "completedCount" منفصل لم يكن مطلوبًا صراحة
    // بالـ schema المعتمدة. موثَّق كتقريب، وليس قياسًا دقيقًا.
    const maxRatingCount = Math.max(1, ...items.map((i) => i.ratingCount));

    const recentActivityCounts = await Promise.all(items.map((i) => countRecentActivity(i.id)));
    const maxRecentActivity = Math.max(1, ...recentActivityCounts);

    const updates = items.map((item, index) => {
      const normalizedViews = Number(item.viewCount) / maxViews;
      const normalizedFavorites = item.favoriteCount / maxFavorites;
      const normalizedCompletion = item.ratingCount / maxRatingCount;
      const normalizedRecent = recentActivityCounts[index] / maxRecentActivity;

      const score =
        normalizedViews * WEIGHTS.views +
        normalizedFavorites * WEIGHTS.favorites +
        normalizedCompletion * WEIGHTS.completionRate +
        normalizedRecent * WEIGHTS.recentActivity;

      return { id: item.id, score };
    });

    // تحديثات فردية ضمن معاملة واحدة — Prisma لا يدعم bulk-update
    // بقيم مختلفة لكل صف بعملية واحدة (لا يوجد "UPDATE ... CASE"
    // مُولَّد تلقائيًا)، فهذا أفضل بديل متاح ضمن طبقة الـ ORM دون
    // اللجوء لـ raw SQL.
    await this.prisma.$transaction(
      updates.map(({ id, score }) => delegate.update({ where: { id }, data: { trendingScore: score } })),
    );

    this.logger.log(`Recalculated trendingScore for ${updates.length} ${table} items on site ${siteId}`);
    return updates.length;
  }
}
