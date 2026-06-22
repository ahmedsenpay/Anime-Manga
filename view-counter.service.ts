import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';

const VIEW_COUNT_PREFIX = 'viewcount:pending';

/**
 * بدل UPDATE مباشر على anime.viewCount/episode.viewCount عند كل
 * طلب مشاهدة (عنق زجاجة مؤكد على محتوى رائج)، نزيد عدّادًا في
 * Redis فورًا، ويقوم BullMQ worker (وحدة Trending القادمة) بقراءة
 * هذه العدّادات دوريًا ومزامنتها لقاعدة البيانات دفعة واحدة عبر
 * increment، ثم تصفيرها.
 *
 * المفتاح يحمل نوع الكيان لتفادي تعارض IDs بين anime/episode/manga.
 */
@Injectable()
export class ViewCounterService {
  constructor(private readonly redis: RedisService) {}

  async increment(entityType: 'anime' | 'episode' | 'manga' | 'manga_chapter' | 'novel' | 'novel_chapter', id: string): Promise<void> {
    const client = this.redis.getClient();
    await client.hincrby(`${VIEW_COUNT_PREFIX}:${entityType}`, id, 1);
  }

  /** يُستخدم من BullMQ worker لقراءة كل العدّادات المعلَّقة لنوع معين، ثم تصفيرها. */
  async flushPending(entityType: string): Promise<Record<string, number>> {
    const client = this.redis.getClient();
    const key = `${VIEW_COUNT_PREFIX}:${entityType}`;
    const all = await client.hgetall(key);
    if (Object.keys(all).length) {
      await client.del(key);
    }
    return Object.fromEntries(Object.entries(all).map(([id, count]) => [id, Number(count)]));
  }
}
