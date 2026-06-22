import { Module } from '@nestjs/common';
import { CommunityController } from './community.controller';
import { ReviewController } from './review.controller';
import { CommentController } from './comment.controller';
import { BookmarkService } from './bookmark.service';
import { ListEntryService } from './list-entry.service';
import { ReviewService } from './review.service';
import { CommentService } from './comment.service';
import { FollowService } from './follow.service';
import { ContentResolverService } from './utils/content-resolver.service';

@Module({
  controllers: [CommunityController, ReviewController, CommentController],
  providers: [
    ContentResolverService,
    BookmarkService,
    ListEntryService,
    ReviewService,
    CommentService,
    FollowService,
  ],
  exports: [ReviewService, CommentService],
})
export class CommunityModule {}
