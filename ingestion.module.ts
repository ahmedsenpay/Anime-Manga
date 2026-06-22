import { Module } from '@nestjs/common';
import { IngestionController } from './ingestion.controller';
import { IngestionService } from './ingestion.service';
import { IngestionApiKeyGuard } from './guards/ingestion-api-key.guard';

@Module({
  controllers: [IngestionController],
  providers: [IngestionService, IngestionApiKeyGuard],
  exports: [IngestionService],
})
export class IngestionModule {}
