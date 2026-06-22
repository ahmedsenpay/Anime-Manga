import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../modules/prisma/prisma.service';
import { RedisService } from '../modules/redis/redis.service';
import { SEO_HIT_SYNC_QUEUE } from './queue.constants';

/**
 * يُفرّغ عدّادات نقرات إعادة التوجيه (مُجمَّعة بـ Redis HINCRBY عبر
 * SeoRedirectService.recordHit) إلى أعمدة hitCount/lastHitAt
 * الفعلية بجدول SeoRedirect. بدون هذا الـ processor، هذي الأعمدة
 * تبقى صفر دائمًا رغم أن الغرض المعلن منها بتعليق الـ schema
 * الأصلية هو "confirm redirect is actually being hit" — هذا
 * processor يحقق الغرض فعليًا، بنفس نمط ViewCountSyncProcessor.
 */
@Processor(SEO_HIT_SYNC_QUEUE)
export class SeoHitSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(SeoHitSyncProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {
    super();
  }

  async process(_job: Job): Promise<void> {
    const client = this.redis.getClient();
    const hitKeys = await client.keys('seo:redirect:hits:*');

    for (const key of hitKeys) {
      const siteId = key.replace('seo:redirect:hits:', '');
      const pending = await client.hgetall(key);
      const oldPaths = Object.keys(pending);

      if (oldPaths.length === 0) continue;

      await client.del(key);

      const now = new Date();
      await this.prisma.$transaction(
        oldPaths.map((oldPath) =>
          this.prisma.seoRedirect.updateMany({
            where: { siteId, oldPath },
            data: { hitCount: { increment: Number(pending[oldPath]) }, lastHitAt: now },
          }),
        ),
      );

      this.logger.log(`Synced redirect hit counts for ${oldPaths.length} paths on site ${siteId}`);
    }
  }
}
