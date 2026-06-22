import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { TrendingQueryService } from './trending-query.service';

class TakeQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  take?: number = 20;
}

class SeasonalQueryDto extends TakeQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number = new Date().getFullYear();
}

@Controller('trending')
@UseGuards(TenantGuard)
export class TrendingController {
  constructor(private readonly trendingQueryService: TrendingQueryService) {}

  @Public()
  @Get('anime')
  trendingAnime(@CurrentSite('id') siteId: string, @Query() query: TakeQueryDto) {
    return this.trendingQueryService.getTrendingAnime(siteId, query.take);
  }

  @Public()
  @Get('manga')
  trendingManga(@CurrentSite('id') siteId: string, @Query() query: TakeQueryDto) {
    return this.trendingQueryService.getTrendingManga(siteId, query.take);
  }

  @Public()
  @Get('novel')
  trendingNovel(@CurrentSite('id') siteId: string, @Query() query: TakeQueryDto) {
    return this.trendingQueryService.getTrendingNovel(siteId, query.take);
  }

  @Public()
  @Get('seasonal')
  seasonal(@CurrentSite('id') siteId: string, @Query() query: SeasonalQueryDto) {
    return this.trendingQueryService.getSeasonalAnime(siteId, query.year!, query.take);
  }

  @Public()
  @Get('latest-episodes')
  latestEpisodes(@CurrentSite('id') siteId: string, @Query() query: TakeQueryDto) {
    return this.trendingQueryService.getLatestEpisodes(siteId, query.take);
  }
}
