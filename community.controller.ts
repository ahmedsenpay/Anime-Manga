import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ListStatus } from '@prisma/client';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { BookmarkService } from './bookmark.service';
import { ListEntryService } from './list-entry.service';
import { FollowService } from './follow.service';
import { ContentRefDto, SetListStatusDto } from './dto/community.dto';

/**
 * كل المسارات هنا تتطلب JWT (لا يوجد @Public() — JwtAuthGuard
 * العالمي يطبَّق افتراضيًا) لأنها تخص بيانات المستخدم الشخصية.
 */
@Controller()
@UseGuards(TenantGuard)
export class CommunityController {
  constructor(
    private readonly bookmarkService: BookmarkService,
    private readonly listEntryService: ListEntryService,
    private readonly followService: FollowService,
  ) {}

  // --- المفضلة ---

  @Post('me/bookmarks/toggle')
  toggleBookmark(
    @CurrentUser('sub') userId: string,
    @CurrentSite('id') siteId: string,
    @Body() dto: ContentRefDto,
  ) {
    return this.bookmarkService.toggle(userId, siteId, dto);
  }

  @Get('me/bookmarks')
  findBookmarks(@CurrentUser('sub') userId: string) {
    return this.bookmarkService.findAllForUser(userId);
  }

  // --- قوائم التتبع ---

  @Post('me/list')
  setListStatus(
    @CurrentUser('sub') userId: string,
    @CurrentSite('id') siteId: string,
    @Body() dto: SetListStatusDto,
  ) {
    return this.listEntryService.setStatus(userId, siteId, dto);
  }

  @Delete('me/list')
  removeListEntry(
    @CurrentUser('sub') userId: string,
    @CurrentSite('id') siteId: string,
    @Body() dto: ContentRefDto,
  ) {
    return this.listEntryService.remove(userId, siteId, dto.contentType, dto.contentId);
  }

  @Get('me/list')
  findList(@CurrentUser('sub') userId: string, @Query('status') status?: ListStatus) {
    return this.listEntryService.findAllForUser(userId, status);
  }

  // --- نظام المتابعة ---

  @Post('users/:id/follow')
  toggleFollow(@CurrentUser('sub') followerId: string, @Param('id') followingId: string) {
    return this.followService.toggle(followerId, followingId);
  }

  @Get('users/:id/followers')
  findFollowers(@Param('id') userId: string) {
    return this.followService.findFollowers(userId);
  }

  @Get('users/:id/following')
  findFollowing(@Param('id') userId: string) {
    return this.followService.findFollowing(userId);
  }
}
