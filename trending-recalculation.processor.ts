import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ContentType } from '@prisma/client';
import { PrismaService } from '../modules/prisma/prisma.service';
import { TrendingCalculatorService } from '../modules/trending/trending-calculator.service';
import { TRENDING_RECALC_QUEUE } from './queue.constants';

@Processor(TRENDING_RECALC_QUEUE)
export class TrendingRecalculationProcessor extends WorkerHost {
  private readonly logger = new Logger(TrendingRecalculationProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly trendingCalculator: TrendingCalculatorService,
  ) {
    super();
  }

  async process(_job: Job): Promise<void> {
    const sites = await this.prisma.site.findMany({ where: { isActive: true }, select: { id: true } });

    for (const site of sites) {
      for (const contentType of [ContentType.ANIME, ContentType.MANGA, ContentType.NOVEL]) {
        try {
          await this.trendingCalculator.recalculateForSite(site.id, contentType);
        } catch (err) {
          // فشل حساب trending لموقع واحد لا يجب أن يوقف باقي
          // المواقع — يُسجَّل الخطأ ويُكمل الـ loop.
          this.logger.error(
            `Failed to recalculate trending for site ${site.id} / ${contentType}: ${(err as Error).message}`,
          );
        }
      }
    }
  }
}
