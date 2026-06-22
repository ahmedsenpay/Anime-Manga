import { Global, Module } from '@nestjs/common';
import { ViewCounterService } from './view-counter.service';

/**
 * @Global() لأن ViewCounterService ستُستخدم من Anime وManga وNovel
 * وWorker الـ trending لاحقًا — تسجيلها مرة واحدة هنا أبسط من
 * استيرادها بكل module على حدة.
 */
@Global()
@Module({
  providers: [ViewCounterService],
  exports: [ViewCounterService],
})
export class SharedModule {}
