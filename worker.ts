import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { getQueueToken } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { WorkerModule } from './worker.module';
import { VIEW_COUNT_SYNC_QUEUE, TRENDING_RECALC_QUEUE, SEO_HIT_SYNC_QUEUE } from './queues/queue.constants';

const logger = new Logger('Worker');

/**
 * نقطة دخول منفصلة عن main.ts (الـ HTTP API) — هذا الـ process لا
 * يفتح أي port، فقط يستهلك الـ queues المسجَّلة. متوافق مع قرار
 * Dockerfile.worker المعتمد بالـ Phase 1 (نفس الـ codebase، entry
 * مختلف، container منفصل).
 *
 * يُشغَّل عبر: node dist/worker.js  (أو "npm run worker")
 */
async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule);

  const viewCountQueue = app.get<Queue>(getQueueToken(VIEW_COUNT_SYNC_QUEUE));
  const trendingQueue = app.get<Queue>(getQueueToken(TRENDING_RECALC_QUEUE));
  const seoHitQueue = app.get<Queue>(getQueueToken(SEO_HIT_SYNC_QUEUE));

  // مزامنة عدّادات المشاهدة كل دقيقة — عدّاد Redis بسيط لا يحتمل
  // تأخيرًا طويلًا، لكنه أيضًا لا يحتاج فورية مطلقة (المشاهدات
  // المعروضة بصفحة التفاصيل دقة "قريبة من اللحظة" كافية تمامًا).
  await viewCountQueue.add(
    'sync',
    {},
    { repeat: { every: 60_000 }, removeOnComplete: true, removeOnFail: 50 },
  );

  // إعادة حساب trendingScore كل 15 دقيقة — عملية أثقل (تمر على كل
  // محتوى بكل موقع)، لا تحتاج تكرارًا بنفس وتيرة عدّاد المشاهدات.
  await trendingQueue.add(
    'recalculate',
    {},
    { repeat: { every: 15 * 60_000 }, removeOnComplete: true, removeOnFail: 50 },
  );

  // مزامنة عدّادات نقرات إعادة التوجيه كل 5 دقائق — إحصائي بحت،
  // لا حرج زمني، التكرار أبطأ من عدّاد المشاهدات عمدًا.
  await seoHitQueue.add(
    'sync',
    {},
    { repeat: { every: 5 * 60_000 }, removeOnComplete: true, removeOnFail: 50 },
  );

  logger.log(
    'Worker started — view-count-sync (60s), trending-recalculation (15m), and seo-hit-sync (5m) scheduled',
  );
}

bootstrap().catch((err) => {
  logger.error(`Worker failed to start: ${err.message}`);
  process.exit(1);
});
