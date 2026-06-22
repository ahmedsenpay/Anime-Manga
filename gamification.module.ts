import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { GamificationController } from './gamification.controller';
import { XpService } from './xp.service';
import { BadgeService } from './badge.service';
import { BadgeRuleEngine } from './rules/badge-rule.engine';
import { GamificationListener } from './gamification.listener';

@Module({
  imports: [NotificationsModule],
  controllers: [GamificationController],
  providers: [XpService, BadgeService, BadgeRuleEngine, GamificationListener],
  exports: [XpService, BadgeService],
})
export class GamificationModule {}
