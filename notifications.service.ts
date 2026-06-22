import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { NotificationType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * نقطة مركزية لإنشاء إشعار شخصي — تُستدعى من وحدات أخرى (مباشرة
   * أو عبر مستمع أحداث مشابه لـ GamificationListener، حسب درجة
   * الفصل المطلوبة لكل حالة استخدام).
   */
  async notifyUser(userId: string, type: NotificationType, title: string, body?: string, link?: string) {
    return this.prisma.notification.create({
      data: { userId, type, title, body, link },
    });
  }

  /** إعلان على مستوى الموقع كامل — userId=null يعني "يخص كل مستخدمي هذا الموقع". */
  async createAnnouncement(siteId: string, type: NotificationType, title: string, body?: string, link?: string) {
    return this.prisma.notification.create({
      data: { siteId, type, title, body, link },
    });
  }

  /**
   * يجلب إشعارات المستخدم الشخصية مدموجة مع إعلانات موقعه العامة،
   * مرتّبة معًا بالتاريخ. الدمج يحدث بمستوى التطبيق (استعلامان ثم
   * دمج وترتيب يدوي) وليس بـ OR بسيط على مستوى SQL، لأن
   * "إشعاراتي" بهذا الـ schema المعتمدة فعليًا تعني اتحاد مجموعتين
   * منفصلتين منطقيًا (سجلات شخصية + إعلانات عامة)، لا فلترة واحدة.
   *
   * الترقيم هنا يعتمد على cursor زمني (createdAt) لا id — لأن
   * id-based cursor (المستخدم بكل وحدة محتوى أخرى بالمشروع) يفترض
   * مصدر بيانات واحد مرتّب؛ هنا عندنا مصدرين منفصلين يُدمَجان
   * يدويًا، فلا يوجد "id سابق" ذو معنى موحّد عبرهما. cursor زمني
   * يحل هذا بشكل صحيح رياضيًا: "أعطني كل شيء أقدم من هذا التاريخ"
   * ينطبق بنفس المعنى على كلا المصدرين.
   *
   * قيد معروف يستحق الذكر صراحة: isRead على إعلان عام (siteId
   * مُعبّأ، userId فارغ) هو حقل واحد على مستوى السجل بالكامل،
   * وليس لكل مستخدم على حدة — الـ schema المعتمدة بالمرحلة 2 لا
   * تحتوي جدول وسيط (مثل UserNotificationRead) يفصل حالة "مقروء"
   * لكل مستخدم بمعزل عن الآخرين. عمليًا: أول مستخدم يضغط "read" على
   * إعلان عام سيجعله يظهر كمقروء لكل المستخدمين الآخرين أيضًا. هذا
   * قيد تصميم موروث من الـ schema المعتمدة، لا خطأ بهذه الوحدة —
   * لو السلوك المطلوب فعليًا هو "مقروء لكل مستخدم بمعزل"، يلزم
   * migration إضافية تضيف جدول وسيط مخصص لذلك.
   */
  async findForUser(userId: string, siteId: string, beforeTimestamp?: string, take = 20, unreadOnly = false) {
    const before = beforeTimestamp ? new Date(beforeTimestamp) : undefined;

    const personalWhere: Prisma.NotificationWhereInput = {
      userId,
      ...(unreadOnly && { isRead: false }),
      ...(before && { createdAt: { lt: before } }),
    };
    const announcementWhere: Prisma.NotificationWhereInput = {
      siteId,
      userId: null,
      ...(unreadOnly && { isRead: false }),
      ...(before && { createdAt: { lt: before } }),
    };

    // كل مصدر يُجلب بحد take كامل بشكل منفصل (وليس take/2) لضمان
    // أن الدمج النهائي لا يفوّت سجلات حتى لو كل النتائج جاءت من
    // مصدر واحد فقط — ثم slice(0, take) بعد الدمج يقطع للحد
    // الصحيح. هذا يعني الاستعلام يجلب أكثر من اللازم نظريًا
    // (worst case)، تكلفة معقولة مقابل صحة النتائج.
    const [personal, announcements] = await Promise.all([
      this.prisma.notification.findMany({ where: personalWhere, orderBy: { createdAt: 'desc' }, take }),
      this.prisma.notification.findMany({ where: announcementWhere, orderBy: { createdAt: 'desc' }, take }),
    ]);

    const merged = [...personal, ...announcements]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, take);

    const nextCursor = merged.length === take ? merged[merged.length - 1].createdAt.toISOString() : null;

    return { items: merged, nextCursor };
  }

  async markAsRead(userId: string, notificationId: string) {
    const notification = await this.prisma.notification.findUnique({ where: { id: notificationId } });
    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    // إعلان عام (userId=null) يمكن لأي مستخدم بنفس الموقع تعليمه
    // كمقروء (راجع القيد الموثَّق أعلاه)؛ إشعار شخصي يجب أن يخص
    // المستخدم الحالي حصرًا.
    if (notification.userId && notification.userId !== userId) {
      throw new ForbiddenException('You can only mark your own notifications as read');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  async markAllAsRead(userId: string): Promise<{ count: number }> {
    const result = await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { count: result.count };
  }

  async getUnreadCount(userId: string, siteId: string): Promise<number> {
    const [personalCount, announcementCount] = await Promise.all([
      this.prisma.notification.count({ where: { userId, isRead: false } }),
      this.prisma.notification.count({ where: { siteId, userId: null, isRead: false } }),
    ]);
    return personalCount + announcementCount;
  }
}
