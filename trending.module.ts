import { Module } from '@nestjs/common';
import { TrendingController } from './trending.controller';
import { TrendingQueryService } from './trending-query.service';
import { TrendingCalculatorService } from './trending-calculator.service';

@Module({
  controllers: [TrendingController],
  providers: [TrendingQueryService, TrendingCalculatorService],
  exports: [TrendingCalculatorService],
})
export class TrendingModule {}
