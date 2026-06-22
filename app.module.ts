import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { PrismaModule } from './modules/prisma/prisma.module';
import { RedisModule } from './modules/redis/redis.module';
import { SharedModule } from './modules/shared/shared.module';
import { TenantModule } from './modules/tenant/tenant.module';
import { TenantMiddleware } from './modules/tenant/tenant.middleware';
import { AuthModule } from './modules/auth/auth.module';
import { IngestionModule } from './modules/ingestion/ingestion.module';
import { AnimeModule } from './modules/anime/anime.module';
import { MangaModule } from './modules/manga/manga.module';
import { NovelModule } from './modules/novel/novel.module';
import { CommunityModule } from './modules/community/community.module';
import { SearchModule } from './modules/search/search.module';
import { TrendingModule } from './modules/trending/trending.module';
import { GamificationModule } from './modules/gamification/gamification.module';
import { SeoModule } from './modules/seo/seo.module';
import { NotificationsModule } from './modules/notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    EventEmitterModule.forRoot(),
    PrismaModule,
    RedisModule,
    SharedModule,
    TenantModule,
    AuthModule,
    IngestionModule,
    AnimeModule,
    MangaModule,
    NovelModule,
    CommunityModule,
    SearchModule,
    TrendingModule,
    NotificationsModule,
    GamificationModule,
    SeoModule,
    // Every table in the Phase 2 approved schema now has a
    // corresponding backend module. QueueModule (BullMQ) remains
    // intentionally separate — see worker.module.ts.
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(TenantMiddleware)
      .exclude(
        { path: 'health', method: RequestMethod.GET },
        { path: 'metrics', method: RequestMethod.GET },
      )
      .forRoutes({ path: '*', method: RequestMethod.ALL });
  }
}
