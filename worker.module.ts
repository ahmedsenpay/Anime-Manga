import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './modules/prisma/prisma.module';
import { RedisModule } from './modules/redis/redis.module';
import { SharedModule } from './modules/shared/shared.module';
import { QueueModule } from './queues/queue.module';

/**
 * عمدًا لا يستورد TenantModule/AuthModule/أي Controller — هذا
 * process لا يستقبل طلبات HTTP أبدًا، فقط يعالج BullMQ jobs.
 * استيراد middleware/guards الخاصة بالطلبات هنا سيكون بلا فائدة
 * ومصدر التباس حول ما الذي يعمل فعليًا.
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    RedisModule,
    SharedModule,
    QueueModule,
  ],
})
export class WorkerModule {}
