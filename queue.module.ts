import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TrendingModule } from '../modules/trending/trending.module';
import { ViewCountSyncProcessor } from './view-count-sync.processor';
import { TrendingRecalculationProcessor } from './trending-recalculation.processor';
import { SeoHitSyncProcessor } from './seo-hit-sync.processor';
import { VIEW_COUNT_SYNC_QUEUE, TRENDING_RECALC_QUEUE, SEO_HIT_SYNC_QUEUE } from './queue.constants';

export { VIEW_COUNT_SYNC_QUEUE, TRENDING_RECALC_QUEUE, SEO_HIT_SYNC_QUEUE };

@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: { url: config.get<string>('REDIS_URL', 'redis://localhost:6379') },
      }),
    }),
    BullModule.registerQueue(
      { name: VIEW_COUNT_SYNC_QUEUE },
      { name: TRENDING_RECALC_QUEUE },
      { name: SEO_HIT_SYNC_QUEUE },
    ),
    TrendingModule,
  ],
  providers: [ViewCountSyncProcessor, TrendingRecalculationProcessor, SeoHitSyncProcessor],
  exports: [ViewCountSyncProcessor, TrendingRecalculationProcessor, SeoHitSyncProcessor],
})
export class QueueModule {}
