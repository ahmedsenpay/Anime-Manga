import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { Site, UserRole } from '@prisma/client';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { XpService } from './xp.service';
import { BadgeService } from './badge.service';
import { CreateBadgeDto } from './dto/gamification.dto';

@Controller()
@UseGuards(TenantGuard)
export class GamificationController {
  constructor(
    private readonly xpService: XpService,
    private readonly badgeService: BadgeService,
  ) {}

  @Get('me/xp')
  getMyProgress(@CurrentUser('sub') userId: string) {
    return this.xpService.getProgress(userId);
  }

  @Get('me/badges')
  getMyBadges(@CurrentUser('sub') userId: string) {
    return this.badgeService.findAllForUser(userId);
  }

  @Public()
  @Get('badges')
  getAllBadges(@CurrentSite('id') siteId: string) {
    return this.badgeService.findAllForSite(siteId);
  }

  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Post('badges')
  createBadge(@CurrentSite() site: Site, @Body() dto: CreateBadgeDto) {
    return this.badgeService.create(site.id, dto);
  }

  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Delete('badges/:id')
  removeBadge(@CurrentSite('id') siteId: string, @Param('id') id: string) {
    return this.badgeService.remove(siteId, id);
  }
}
