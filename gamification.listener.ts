import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationType } from '@prisma/client';
import { XpService, XP_REWARDS } from './xp.service';
import { BadgeService } from './badge.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  GAMIFICATION_EVENTS,
  ChapterCompletedEvent,
  CommentCreatedEvent,
  EpisodeCompletedEvent,
  ReviewCreatedEvent,
} from './gamification.events';

/**
 * يستمع لأحداث تُطلقها وحدات أخرى (Community، Anime، Manga، Novel)
 * عبر EventEmitter2، ويُترجمها لمنح XP + فحص شارات + إشعار
 * المستخدم عند حدوث ترقية مستوى أو فتح شارة. هذا يفصل
 * Gamification تمامًا عن باقي الوحدات: لا CommunityModule ولا
 * AnimeModule يحقنان GamificationService مباشرة، فقط يطلقان حدثًا
 * عامًا لا يعرفان من يستمع إليه أو ماذا يحدث بعده.
 */
@Injectable()
export class GamificationListener {
  private readonly logger = new Logger(GamificationListener.name);

  constructor(
    private readonly xpService: XpService,
    private readonly badgeService: BadgeService,
    private readonly notificationsService: NotificationsService,
  ) {}

  @OnEvent(GAMIFICATION_EVENTS.EPISODE_COMPLETED)
  async onEpisodeCompleted(payload: EpisodeCompletedEvent) {
    await this.grantAndCheck(payload.userId, payload.siteId, XP_REWARDS.EPISODE_COMPLETED);
  }

  @OnEvent(GAMIFICATION_EVENTS.CHAPTER_COMPLETED)
  async onChapterCompleted(payload: ChapterCompletedEvent) {
    await this.grantAndCheck(payload.userId, payload.siteId, XP_REWARDS.CHAPTER_COMPLETED);
  }

  @OnEvent(GAMIFICATION_EVENTS.REVIEW_CREATED)
  async onReviewCreated(payload: ReviewCreatedEvent) {
    await this.grantAndCheck(payload.userId, payload.siteId, XP_REWARDS.REVIEW_CREATED);
  }

  @OnEvent(GAMIFICATION_EVENTS.COMMENT_CREATED)
  async onCommentCreated(payload: CommentCreatedEvent) {
    await this.grantAndCheck(payload.userId, payload.siteId, XP_REWARDS.COMMENT_CREATED);
  }

  private async grantAndCheck(userId: string, siteId: string, xpAmount: number) {
    try {
      const xpResult = await this.xpService.grant(userId, xpAmount);

      if (xpResult.leveledUp) {
        await this.notificationsService.notifyUser(
          userId,
          NotificationType.ACHIEVEMENT_UNLOCKED,
          `You reached level ${xpResult.level}!`,
          `Congratulations — your activity earned you a new level.`,
        );
      }

      const newBadgeNames = await this.badgeService.checkAndGrantEligible(userId, siteId);
      for (const badgeName of newBadgeNames) {
        await this.notificationsService.notifyUser(
          userId,
          NotificationType.ACHIEVEMENT_UNLOCKED,
          `Badge unlocked: ${badgeName}`,
        );
      }
    } catch (err) {
      // فشل منح XP/شارة/إشعار لا يجب أن يُفشل العملية الأصلية
      // (إكمال حلقة، كتابة مراجعة...) — الـ listener معزول أصلًا
      // (event-driven، غير مُنتظر)، لكن التسجيل هنا يحافظ على
      // رؤية الأخطاء بدل ابتلاعها صامتة.
      this.logger.error(`Gamification processing failed for user ${userId}: ${(err as Error).message}`);
    }
  }
}
