import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { BulkCreateSeoRedirectDto, CreateSeoRedirectDto } from './dto/seo-redirect.dto';

const REDIS_KEY_PREFIX = 'seo:redirect';
// بدون TTL — الـ ledger نفسه هو مصدر الحقيقة المستمر طوال فترة
// الهجرة (قد تمتد لأشهر)، فالحذف من Redis يحدث فقط عند حذف
// السجل من Postgres صراحة، لا بانتهاء صلاحية عشوائي.

@Injectable()
export class SeoRedirectService {
  private readonly logger = new Logger(SeoRedirectService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /**
   * نقطة البحث الحرجة للأداء — يُستدعى من Next.js Edge Middleware
   * (عبر endpoint داخلي) أو يمكن لاحقًا أن يُستبدل بقراءة Redis
   * مباشرة من الـ edge function نفسها لو شُغِّلت بنفس شبكة Redis.
   * Redis أولًا دائمًا؛ Postgres هو fallback نادر فقط (cache miss
   * بعد إعادة تشغيل Redis أو سجل لم يُكتب بعد لأي سبب).
   */
  async lookup(siteId: string, oldPath: string): Promise<{ newPath: string; statusCode: number } | null> {
    const cacheKey = this.redisKey(siteId, oldPath);
    const cached = await this.redis.getJson<{ newPath: string; statusCode: number }>(cacheKey);
    if (cached) {
      this.recordHit(siteId, oldPath).catch(() => undefined); // غير مُنتظر، لا يُبطئ الاستجابة
      return cached;
    }

    const record = await this.prisma.seoRedirect.findUnique({
      where: { siteId_oldPath: { siteId, oldPath } },
    });
    if (!record) return null;

    const result = { newPath: record.newPath, statusCode: record.statusCode };
    await this.redis.setJson(cacheKey, result); // إعادة تعبئة الـ cache بعد miss
    this.recordHit(siteId, oldPath).catch(() => undefined);
    return result;
  }

  async create(siteId: string, dto: CreateSeoRedirectDto) {
    const existing = await this.prisma.seoRedirect.findUnique({
      where: { siteId_oldPath: { siteId, oldPath: dto.oldPath } },
    });
    if (existing) {
      throw new ConflictException(`A redirect for "${dto.oldPath}" already exists on this site`);
    }

    const record = await this.prisma.seoRedirect.create({
      data: {
        siteId,
        oldPath: dto.oldPath,
        newPath: dto.newPath,
        contentType: dto.contentType,
        statusCode: dto.statusCode ?? 301,
      },
    });

    await this.syncToRedis(siteId, record.oldPath, record.newPath, record.statusCode);
    return record;
  }

  /**
   * استيراد جماعي — يخدم سيناريو هجرة 21,000+ صفحة دفعة واحدة بدل
   * طلب HTTP منفصل لكل رابط. مزامنة Redis تحدث بعد نجاح الالتزام
   * بـ Postgres بالكامل (نفس مبدأ "الحدث بعد الـ commit" المُطبَّق
   * بوحدة Gamification).
   */
  async bulkCreate(siteId: string, dto: BulkCreateSeoRedirectDto): Promise<{ created: number; skipped: number }> {
    const existingPaths = await this.prisma.seoRedirect.findMany({
      where: { siteId, oldPath: { in: dto.redirects.map((r) => r.oldPath) } },
      select: { oldPath: true },
    });
    const existingSet = new Set(existingPaths.map((r) => r.oldPath));

    const toCreate = dto.redirects.filter((r) => !existingSet.has(r.oldPath));

    if (toCreate.length === 0) {
      return { created: 0, skipped: dto.redirects.length };
    }

    await this.prisma.seoRedirect.createMany({
      data: toCreate.map((r) => ({
        siteId,
        oldPath: r.oldPath,
        newPath: r.newPath,
        contentType: r.contentType,
        statusCode: r.statusCode ?? 301,
      })),
    });

    await Promise.all(
      toCreate.map((r) => this.syncToRedis(siteId, r.oldPath, r.newPath, r.statusCode ?? 301)),
    );

    this.logger.log(
      `Bulk-imported ${toCreate.length} SEO redirects for site ${siteId} (${dto.redirects.length - toCreate.length} skipped as duplicates)`,
    );

    return { created: toCreate.length, skipped: dto.redirects.length - toCreate.length };
  }

  async remove(siteId: string, id: string) {
    const record = await this.prisma.seoRedirect.findUnique({ where: { id } });
    if (!record || record.siteId !== siteId) {
      throw new NotFoundException('Redirect not found on this site');
    }

    await this.prisma.seoRedirect.delete({ where: { id } });
    await this.redis.del(this.redisKey(siteId, record.oldPath));
  }

  async findAll(siteId: string, cursor?: string, take = 50) {
    const items = await this.prisma.seoRedirect.findMany({
      where: { siteId },
      orderBy: { createdAt: 'desc' },
      take,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });
    const nextCursor = items.length === take ? items[items.length - 1].id : null;
    return { items, nextCursor };
  }

  private async syncToRedis(siteId: string, oldPath: string, newPath: string, statusCode: number): Promise<void> {
    await this.redis.setJson(this.redisKey(siteId, oldPath), { newPath, statusCode });
  }

  /**
   * عدّاد المطابقات يستخدم نفس نمط ViewCounterService (Redis
   * HINCRBY، بدون كتابة Postgres مباشرة بكل طلب) — هذا الحقل
   * إحصائي بحت (تأكيد أن إعادة التوجيه فعليًا تُستخدم)، لا يستحق
   * عبء كتابة DB متزامن بمسار حرج للأداء كهذا.
   */
  private async recordHit(siteId: string, oldPath: string): Promise<void> {
    const client = this.redis.getClient();
    await client.hincrby(`seo:redirect:hits:${siteId}`, oldPath, 1);
  }

  private redisKey(siteId: string, oldPath: string): string {
    return `${REDIS_KEY_PREFIX}:${siteId}:${oldPath}`;
  }
}
