import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Site, UserRole } from '@prisma/client';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { NotificationsService } from './notifications.service';
import { CreateAnnouncementDto, CreateUserNotificationDto, FindNotificationsQueryDto } from './dto/notifications.dto';

/**
 * كل المسارات هنا تتطلب JWT (لا @Public()) — الإشعارات بيانات
 * شخصية بطبيعتها، حتى الإعلانات العامة تُقرأ ضمن سياق "إشعاراتي".
 */
@Controller()
@UseGuards(TenantGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('me/notifications')
  findMine(
    @CurrentUser('sub') userId: string,
    @CurrentSite('id') siteId: string,
    @Query() query: FindNotificationsQueryDto,
  ) {
    return this.notificationsService.findForUser(userId, siteId, query.cursor, query.take, query.unreadOnly);
  }

  @Get('me/notifications/unread-count')
  unreadCount(@CurrentUser('sub') userId: string, @CurrentSite('id') siteId: string) {
    return this.notificationsService.getUnreadCount(userId, siteId);
  }

  @Patch('me/notifications/:id/read')
  markAsRead(@CurrentUser('sub') userId: string, @Param('id') id: string) {
    return this.notificationsService.markAsRead(userId, id);
  }

  @Patch('me/notifications/read-all')
  markAllAsRead(@CurrentUser('sub') userId: string) {
    return this.notificationsService.markAllAsRead(userId);
  }

  // --- إصدار إشعارات (إداري) ---

  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN, UserRole.MODERATOR)
  @Post('notifications/user')
  notifyUser(@Body() dto: CreateUserNotificationDto) {
    return this.notificationsService.notifyUser(dto.userId, dto.type, dto.title, dto.body, dto.link);
  }

  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Post('notifications/announcement')
  createAnnouncement(@CurrentSite() site: Site, @Body() dto: CreateAnnouncementDto) {
    return this.notificationsService.createAnnouncement(site.id, dto.type, dto.title, dto.body, dto.link);
  }
}
