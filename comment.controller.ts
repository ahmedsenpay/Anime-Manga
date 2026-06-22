import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CommentService } from './comment.service';
import { ContentRefDto, CreateCommentDto, UpdateCommentDto } from './dto/community.dto';

@Controller('comments')
@UseGuards(TenantGuard)
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  @Public()
  @Get()
  findForContent(
    @CurrentSite('id') siteId: string,
    @Query() query: ContentRefDto,
    @Query('cursor') cursor?: string,
  ) {
    return this.commentService.findForContent(siteId, query.contentType, query.contentId, cursor);
  }

  // مُعرَّف قبل ":id" لنفس سبب ترتيب الراوتات اللي طبّقناه بوحدات
  // المحتوى — ":id/replies" أكثر تحديدًا من ":id" العام.
  @Public()
  @Get(':id/replies')
  findReplies(@Param('id') parentId: string, @Query('cursor') cursor?: string) {
    return this.commentService.findReplies(parentId, cursor);
  }

  @Post()
  create(@CurrentUser('sub') userId: string, @CurrentSite('id') siteId: string, @Body() dto: CreateCommentDto) {
    return this.commentService.create(userId, siteId, dto);
  }

  @Patch(':id')
  update(@CurrentUser('sub') userId: string, @Param('id') id: string, @Body() dto: UpdateCommentDto) {
    return this.commentService.update(userId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.commentService.remove(userId, id);
  }
}
