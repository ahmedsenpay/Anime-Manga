import { Logger } from '@nestjs/common';
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PrismaService } from '../modules/prisma/prisma.service';
import { ViewCounterService } from '../modules/shared/view-counter.service';
import { VIEW_COUNT_SYNC_QUEUE } from './queue.constants';

const ENTITY_TABLE_MAP = {
  anime: 'anime',
  episode: 'episode',
  manga: 'manga',
  manga_chapter: 'mangaChapter',
  novel: 'novel',
  novel_chapter: 'novelChapter',
} as const;

/**
 * يُفرّغ عدّادات المشاهدة المعلَّقة في Redis (راجع
 * ViewCounterService) إلى Postgres عبر increment حقيقي لكل سجل،
 * ضمن معاملة واحدة لكل نوع كيان. مُسجَّل كـ BullMQ Processor على
 * طابور "view-count-sync"، يُشغَّله job متكرر (راجع worker.ts).
 */
@Processor(VIEW_COUNT_SYNC_QUEUE)
export class ViewCountSyncProcessor extends WorkerHost {
  private readonly logger = new Logger(ViewCountSyncProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly viewCounter: ViewCounterService,
  ) {
    super();
  }

  async process(_job: Job): Promise<void> {
    for (const entityType of Object.keys(ENTITY_TABLE_MAP) as Array<keyof typeof ENTITY_TABLE_MAP>) {
      await this.syncEntityType(entityType);
    }
  }

  private async syncEntityType(entityType: keyof typeof ENTITY_TABLE_MAP): Promise<void> {
    const pending = await this.viewCounter.flushPending(entityType);
    const ids = Object.keys(pending);

    if (ids.length === 0) return;

    const tableKey = ENTITY_TABLE_MAP[entityType];
    const delegate = (this.prisma as any)[tableKey];

    await this.prisma.$transaction(
      ids.map((id) =>
        delegate.update({
          where: { id },
          data: { viewCount: { increment: pending[id] } },
        }),
      ),
    );

    this.logger.log(`Synced view counts for ${ids.length} ${entityType} records`);
  }
}
