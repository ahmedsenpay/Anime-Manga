import { Module } from '@nestjs/common';
import { SeoRedirectController } from './seo-redirect.controller';
import { SeoRedirectService } from './seo-redirect.service';

@Module({
  controllers: [SeoRedirectController],
  providers: [SeoRedirectService],
})
export class SeoModule {}
