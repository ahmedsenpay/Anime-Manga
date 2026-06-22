import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { SearchService } from './search.service';
import { UnifiedSearchQueryDto } from './dto/search.dto';

@Controller('search')
@UseGuards(TenantGuard)
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Public()
  @Get()
  search(@CurrentSite('id') siteId: string, @Query() query: UnifiedSearchQueryDto) {
    return this.searchService.search(siteId, query);
  }
}
