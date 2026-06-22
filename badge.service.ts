import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BadgeRuleEngine } from './rules/badge-rule.engine';

@Injectable()
export class BadgeService {
  private readonly logger = new Logger(BadgeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ruleEngine: BadgeRuleEngine,
  ) {}

  /**
   * يفحص كل شارات الموقع التي لم يحصل عليها المستخدم بعد، ويمنح
   * أي شارة تحقق شرطها الآن. يُستدعى بعد أحداث قد تؤثر على أهلية
   * شارة (مراجعة جديدة، إكمال عنوان، ترقية مستوى...).
   *
   * الفحص يمر على كل الشارات غير المملوكة في كل مرة (بدون تخمين
   * مسبق لأي شارة "محتمل أنها صارت مؤهلة") — مقبول لحجم شارات
   * معقول (عشرات، وليس آلاف)؛ لو كبر عدد الشارات بشكل كبير لاحقًا
   * يصبح فهرسة أي شارة ترتبط بأي نوع حدث تحسينًا منطقيًا قادمًا.
   */
  async checkAndGrantEligible(userId: string, siteId: string): Promise<string[]> {
    const ownedBadgeIds = await this.prisma.userBadge.findMany({
      where: { userId },
      select: { badgeId: true },
    });
    const ownedIds = new Set(ownedBadgeIds.map((b) => b.badgeId));

    const candidateBadges = await this.prisma.badge.findMany({
      where: { siteId, id: { notIn: [...ownedIds] } },
    });

    const newlyUnlocked: string[] = [];

    for (const badge of candidateBadges) {
      const eligible = await this.ruleEngine.evaluate(userId, badge.unlockCriteria);
      if (eligible) {
        await this.prisma.userBadge.create({ data: { userId, badgeId: badge.id } });
        newlyUnlocked.push(badge.name);
        this.logger.log(`User ${userId} unlocked badge "${badge.name}"`);
      }
    }

    return newlyUnlocked;
  }

  async findAllForUser(userId: string) {
    return this.prisma.userBadge.findMany({
      where: { userId },
      orderBy: { unlockedAt: 'desc' },
      include: { badge: true },
    });
  }

  async findAllForSite(siteId: string) {
    return this.prisma.badge.findMany({ where: { siteId } });
  }

  async create(siteId: string, data: { name: string; description: string; unlockCriteria: string }) {
    const existing = await this.prisma.badge.findUnique({
      where: { siteId_name: { siteId, name: data.name } },
    });
    if (existing) {
      throw new ConflictException(`A badge named "${data.name}" already exists on this site`);
    }

    // تحذير لطيف لو unlockCriteria لا يطابق أي قاعدة مُطبَّقة —
    // الشارة تُنشأ بنجاح بأي حال (قد تُضاف القاعدة لاحقًا بالكود)،
    // لكن المسؤول يستحق معرفة أنها غير فعّالة حاليًا.
    if (!this.ruleEngine.getKnownRuleKeys().includes(data.unlockCriteria)) {
      this.logger.warn(
        `Badge "${data.name}" created with unrecognized unlockCriteria "${data.unlockCriteria}" — it will never auto-unlock until a matching rule is implemented`,
      );
    }

    return this.prisma.badge.create({ data: { siteId, ...data } });
  }

  async remove(siteId: string, badgeId: string) {
    const badge = await this.prisma.badge.findUnique({ where: { id: badgeId }, select: { siteId: true } });
    if (!badge || badge.siteId !== siteId) {
      throw new NotFoundException('Badge not found on this site');
    }
    await this.prisma.badge.delete({ where: { id: badgeId } });
  }
}
