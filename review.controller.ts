import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ReviewService } from './review.service';
import { ContentRefDto, CreateReviewDto, UpdateReviewDto } from './dto/community.dto';

@Controller('reviews')
@UseGuards(TenantGuard)
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Public()
  @Get()
  findForContent(
    @CurrentSite('id') siteId: string,
    @Query() query: ContentRefDto,
    @Query('cursor') cursor?: string,
  ) {
    return this.reviewService.findForContent(siteId, query.contentType, query.contentId, cursor);
  }

  @Post()
  create(@CurrentUser('sub') userId: string, @CurrentSite('id') siteId: string, @Body() dto: CreateReviewDto) {
    return this.reviewService.create(userId, siteId, dto);
  }

  @Patch(':id')
  update(@CurrentUser('sub') userId: string, @Param('id') id: string, @Body() dto: UpdateReviewDto) {
    return this.reviewService.update(userId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.reviewService.remove(userId, id);
  }
}
