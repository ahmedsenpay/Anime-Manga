import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * نقاط XP الممنوحة لكل نوع نشاط. قابلة للتعديل بسهولة من مكان
 * واحد — هذه قيم ابتدائية معقولة، وليست مأخوذة من أي مواصفة
 * رسمية (الـ schema المعتمدة لم تحدد قيمًا رقمية لهذا).
 */
export const XP_REWARDS = {
  EPISODE_COMPLETED: 5,
  CHAPTER_COMPLETED: 5,
  REVIEW_CREATED: 20,
  COMMENT_CREATED: 2,
} as const;

@Injectable()
export class XpService {
  private readonly logger = new Logger(XpService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * يمنح XP لمستخدم ويُحدّث مستواه إذا تجاوز عتبة جديدة. يُرجع
   * leveledUp=true إذا حدثت ترقية مستوى، مفيد لو أردنا لاحقًا
   * إطلاق إشعار "تهانينا، وصلت للمستوى X" من المستدعي.
   */
  async grant(userId: string, amount: number): Promise<{ totalXp: number; level: number; leveledUp: boolean }> {
    // upsert: أول منح XP لمستخدم جديد بدون سجل UserXp مسبق (نظريًا
    // لا يحدث لأن register() ينشئ السجل فورًا، لكن هذا يجعل
    // الدالة آمنة بذاتها بدون افتراض ترتيب استدعاء خارجي).
    const existing = await this.prisma.userXp.upsert({
      where: { userId },
      create: { userId, totalXp: 0, level: 1 },
      update: {},
    });

    const newTotalXp = existing.totalXp + amount;
    const newLevel = this.calculateLevel(newTotalXp);
    const leveledUp = newLevel > existing.level;

    await this.prisma.userXp.update({
      where: { userId },
      data: { totalXp: newTotalXp, level: newLevel },
    });

    if (leveledUp) {
      this.logger.log(`User ${userId} leveled up: ${existing.level} -> ${newLevel}`);
    }

    return { totalXp: newTotalXp, level: newLevel, leveledUp };
  }

  /**
   * صيغة المستوى: level = floor(sqrt(totalXp / 100)) + 1
   *
   * يعني: المستوى 1 يبدأ من 0 XP، المستوى 2 يحتاج 100 XP،
   * المستوى 3 يحتاج 400 XP، المستوى 4 يحتاج 900 XP... كل مستوى
   * يحتاج XP أكبر تدريجيًا من سابقه (نمو تربيعي)، نمط شائع
   * بأنظمة الألعاب لإبطاء وتيرة الترقية بالمستويات العليا.
   *
   * هذه صيغة ابتدائية معقولة، وليست جزءًا من أي مواصفة رسمية —
   * الـ schema المعتمدة بالمرحلة 2 لم تحدد صيغة حساب. قابلة
   * للتعديل بحرية دون أي تأثير على بنية البيانات نفسها.
   */
  calculateLevel(totalXp: number): number {
    return Math.floor(Math.sqrt(totalXp / 100)) + 1;
  }

  async getProgress(userId: string) {
    const xp = await this.prisma.userXp.findUnique({ where: { userId } });
    if (!xp) return { totalXp: 0, level: 1 };
    return xp;
  }
}
