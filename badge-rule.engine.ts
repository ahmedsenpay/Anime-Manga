import { Injectable } from '@nestjs/common';
import { ContentType, ListStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Badge.unlockCriteria بالـ schema المعتمدة هو حقل نصي حر
 * ("machine-readable rule key the worker checks against" حسب
 * تعليق الـ schema الأصلي). هذا المحرّك يربط كل قيمة نصية معروفة
 * بدالة فحص فعلية تُرجع true/false حسب حالة المستخدم الحالية.
 *
 * إضافة شارة جديدة بقاعدة جديدة = إضافة مفتاح جديد بهذا الـ Map،
 * بدون تعديل أي منطق آخر بالنظام (مفتوح للتوسعة، مغلق للتعديل).
 *
 * أمثلة القواعد المدعومة حاليًا قياسية ومحدودة عمدًا — مجموعة
 * ابتدائية، وليست قائمة شاملة لكل شارة ممكنة بمنصة حقيقية.
 */
@Injectable()
export class BadgeRuleEngine {
  constructor(private readonly prisma: PrismaService) {}

  private readonly rules: Record<string, (userId: string) => Promise<boolean>> = {
    wrote_first_review: async (userId) => {
      const count = await this.prisma.review.count({ where: { userId } });
      return count >= 1;
    },
    wrote_10_reviews: async (userId) => {
      const count = await this.prisma.review.count({ where: { userId } });
      return count >= 10;
    },
    wrote_50_reviews: async (userId) => {
      const count = await this.prisma.review.count({ where: { userId } });
      return count >= 50;
    },
    completed_10_anime: async (userId) => {
      const count = await this.prisma.listEntry.count({
        where: { userId, contentType: ContentType.ANIME, status: ListStatus.COMPLETED },
      });
      return count >= 10;
    },
    completed_100_anime: async (userId) => {
      const count = await this.prisma.listEntry.count({
        where: { userId, contentType: ContentType.ANIME, status: ListStatus.COMPLETED },
      });
      return count >= 100;
    },
    reached_level_10: async (userId) => {
      const xp = await this.prisma.userXp.findUnique({ where: { userId } });
      return (xp?.level ?? 1) >= 10;
    },
  };

  /** أسماء القواعد المعروفة فعليًا — تُستخدم للتحقق عند إنشاء شارة جديدة من لوحة الإدارة. */
  getKnownRuleKeys(): string[] {
    return Object.keys(this.rules);
  }

  /**
   * يُرجع false (لا تُمنح الشارة) لو unlockCriteria لا يطابق أي
   * قاعدة معروفة، بدل رمي استثناء — شارة بقاعدة غير مُطبَّقة بعد
   * يجب ألا توقف فحص باقي الشارات.
   */
  async evaluate(userId: string, unlockCriteria: string): Promise<boolean> {
    const rule = this.rules[unlockCriteria];
    if (!rule) return false;
    return rule(userId);
  }
}
