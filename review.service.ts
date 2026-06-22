import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ContentType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ContentResolverService } from './utils/content-resolver.service';
import { CreateReviewDto, UpdateReviewDto } from './dto/community.dto';
import { GAMIFICATION_EVENTS, ReviewCreatedEvent } from '../gamification/gamification.events';

@Injectable()
export class ReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentResolver: ContentResolverService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * إنشاء مراجعة + إعادة حساب avgRating/ratingCount على المحتوى
   * الأب، كل ذلك ضمن transaction واحدة — يمنع وضعًا غير متّسق لو
   * فشل أحد الطرفين، ويتعامل بأمان مع مراجعات متزامنة لنفس
   * المحتوى من مستخدمين مختلفين (الحساب يعتمد على aggregate حقيقي
   * من قاعدة البيانات وقت الكتابة، لا على قيمة قديمة محسوبة بالذاكرة).
   */
  async create(userId: string, siteId: string, dto: CreateReviewDto) {
    const ref = await this.contentResolver.resolve(siteId, dto.contentType, dto.contentId);

    const existing = await this.prisma.review.findFirst({
      where: this.buildUniqueWhere(userId, ref),
    });
    if (existing) {
      throw new ConflictException('You have already reviewed this title — edit your existing review instead');
    }

    const review = await this.prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          userId,
          rating: dto.rating,
          title: dto.title,
          body: dto.body,
          containsSpoilers: dto.containsSpoilers ?? false,
          ...ref,
        },
      });

      await this.recalculateRating(tx, dto.contentType, dto.contentId);

      return created;
    });

    // يُطلَق بعد commit الـ transaction بنجاح فقط — إطلاق الحدث من
    // داخل الـ transaction نفسه كان سيعني أن GamificationListener
    // ممكن يحاول القراءة قبل commit فعلي، وهو خطأ تزامن دقيق يسهل
    // إغفاله. الحدث غير مُنتظر (fire-and-forget) عمدًا: فشل منح XP
    // لا يجب أن يُفشل إنشاء المراجعة نفسها.
    const event: ReviewCreatedEvent = { userId, siteId };
    this.eventEmitter.emit(GAMIFICATION_EVENTS.REVIEW_CREATED, event);

    return review;
  }

  async update(userId: string, reviewId: string, dto: UpdateReviewDto) {
    const review = await this.findOwnedReview(userId, reviewId);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.review.update({
        where: { id: reviewId },
        data: {
          rating: dto.rating,
          title: dto.title,
          body: dto.body,
          containsSpoilers: dto.containsSpoilers,
        },
      });

      if (dto.rating !== undefined) {
        await this.recalculateRating(tx, review.contentType, this.contentIdOf(review));
      }

      return updated;
    });
  }

  async remove(userId: string, reviewId: string) {
    const review = await this.findOwnedReview(userId, reviewId);

    await this.prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id: reviewId } });
      await this.recalculateRating(tx, review.contentType, this.contentIdOf(review));
    });
  }

  async findForContent(siteId: string, contentType: ContentType, contentId: string, cursor?: string, take = 20) {
    await this.contentResolver.resolve(siteId, contentType, contentId);

    const where = this.buildContentWhere(contentType, contentId);

    const items = await this.prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      include: { user: { select: { id: true, username: true, avatar: true } } },
    });

    const nextCursor = items.length === take ? items[items.length - 1].id : null;
    return { items, nextCursor };
  }

  /**
   * يُعيد حساب avgRating وratingCount من بيانات Review الفعلية
   * (aggregate مباشر)، بدل increment/decrement تراكمي عرضة
   * لانحراف تدريجي عن القيمة الحقيقية بمرور الوقت.
   */
  private async recalculateRating(tx: Prisma.TransactionClient, contentType: ContentType, contentId: string) {
    const where = this.buildContentWhere(contentType, contentId);
    const aggregate = await tx.review.aggregate({
      where,
      _avg: { rating: true },
      _count: { rating: true },
    });

    const data = {
      avgRating: aggregate._avg.rating ?? 0,
      ratingCount: aggregate._count.rating,
    };

    switch (contentType) {
      case ContentType.ANIME:
        await tx.anime.update({ where: { id: contentId }, data });
        break;
      case ContentType.MANGA:
        await tx.manga.update({ where: { id: contentId }, data });
        break;
      case ContentType.NOVEL:
        await tx.novel.update({ where: { id: contentId }, data });
        break;
      default: {
        const _exhaustive: never = contentType;
        throw new Error(`Unsupported contentType: ${_exhaustive}`);
      }
    }
  }

  private async findOwnedReview(userId: string, reviewId: string) {
    const review = await this.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    if (review.userId !== userId) {
      throw new ForbiddenException('You can only modify your own reviews');
    }
    return review;
  }

  private contentIdOf(review: { animeId: string | null; mangaId: string | null; novelId: string | null }): string {
    return (review.animeId ?? review.mangaId ?? review.novelId)!;
  }

  private buildContentWhere(contentType: ContentType, contentId: string): Prisma.ReviewWhereInput {
    switch (contentType) {
      case ContentType.ANIME:
        return { animeId: contentId };
      case ContentType.MANGA:
        return { mangaId: contentId };
      case ContentType.NOVEL:
        return { novelId: contentId };
      default: {
        const _exhaustive: never = contentType;
        throw new Error(`Unsupported contentType: ${_exhaustive}`);
      }
    }
  }

  private buildUniqueWhere(userId: string, ref: { animeId?: string; mangaId?: string; novelId?: string }) {
    if (ref.animeId) return { userId, animeId: ref.animeId };
    if (ref.mangaId) return { userId, mangaId: ref.mangaId };
    return { userId, novelId: ref.novelId };
  }
}
