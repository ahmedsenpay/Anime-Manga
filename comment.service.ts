import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { ContentType, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ContentResolverService } from './utils/content-resolver.service';
import { CreateCommentDto, UpdateCommentDto } from './dto/community.dto';
import { CommentCreatedEvent, GAMIFICATION_EVENTS } from '../gamification/gamification.events';

@Injectable()
export class CommentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentResolver: ContentResolverService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(userId: string, siteId: string, dto: CreateCommentDto) {
    const ref = await this.contentResolver.resolve(siteId, dto.contentType, dto.contentId);

    if (dto.parentId) {
      const parent = await this.prisma.comment.findUnique({ where: { id: dto.parentId } });
      if (!parent) {
        throw new NotFoundException('Parent comment not found');
      }
      // يضمن أن الرد فعليًا على نفس قطعة المحتوى — يمنع ربط ردّ
      // بتعليق ينتمي لعنوان مختلف عبر تمرير parentId يدويًا.
      const sameContent =
        parent.animeId === ref.animeId && parent.mangaId === ref.mangaId && parent.novelId === ref.novelId;
      if (!sameContent) {
        throw new BadRequestException('Parent comment does not belong to the same content');
      }
    }

    const comment = await this.prisma.comment.create({
      data: {
        userId,
        parentId: dto.parentId,
        body: dto.body,
        containsSpoilers: dto.containsSpoilers ?? false,
        ...ref,
      },
      include: { user: { select: { id: true, username: true, avatar: true } } },
    });

    const event: CommentCreatedEvent = { userId, siteId };
    this.eventEmitter.emit(GAMIFICATION_EVENTS.COMMENT_CREATED, event);

    return comment;
  }

  async update(userId: string, commentId: string, dto: UpdateCommentDto) {
    const comment = await this.findOwnedEditableComment(userId, commentId);

    return this.prisma.comment.update({
      where: { id: comment.id },
      data: { body: dto.body, containsSpoilers: dto.containsSpoilers, isEdited: true },
    });
  }

  /**
   * Soft delete: المحتوى يُستبدل ولا يُحذف فعليًا، حتى لا تنهار
   * شجرة الردود (طفل بدون أب) إذا كان للتعليق ردود. واجهة العرض
   * تعرض "[comment deleted]" بدل النص الأصلي عندما isDeleted=true.
   */
  async remove(userId: string, commentId: string) {
    const comment = await this.findOwnedEditableComment(userId, commentId);

    await this.prisma.comment.update({
      where: { id: comment.id },
      data: { isDeleted: true, body: '' },
    });
  }

  async findForContent(siteId: string, contentType: ContentType, contentId: string, cursor?: string, take = 20) {
    await this.contentResolver.resolve(siteId, contentType, contentId);

    const where: Prisma.CommentWhereInput = {
      ...this.buildContentWhere(contentType, contentId),
      parentId: null, // الجذور فقط بهذا المستوى؛ الردود تُجلب عبر endpoint منفصل عند الحاجة
    };

    const items = await this.prisma.comment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      include: {
        user: { select: { id: true, username: true, avatar: true } },
        _count: { select: { replies: true } },
      },
    });

    const nextCursor = items.length === take ? items[items.length - 1].id : null;
    return { items, nextCursor };
  }

  async findReplies(parentId: string, cursor?: string, take = 20) {
    const items = await this.prisma.comment.findMany({
      where: { parentId },
      orderBy: { createdAt: 'asc' },
      take,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      include: { user: { select: { id: true, username: true, avatar: true } } },
    });

    const nextCursor = items.length === take ? items[items.length - 1].id : null;
    return { items, nextCursor };
  }

  private async findOwnedEditableComment(userId: string, commentId: string) {
    const comment = await this.prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment || comment.isDeleted) {
      throw new NotFoundException('Comment not found');
    }
    if (comment.userId !== userId) {
      throw new ForbiddenException('You can only modify your own comments');
    }
    return comment;
  }

  private buildContentWhere(contentType: ContentType, contentId: string): Prisma.CommentWhereInput {
    switch (contentType) {
      case ContentType.ANIME:
        return { animeId: contentId };
      case ContentType.MANGA:
        return { mangaId: contentId };
      case ContentType.NOVEL:
        return { novelId: contentId };
      default: {
        const _exhaustive: never = contentType;
        throw new Error(`Unsupported contentType: ${_exhaustive}`);
      }
    }
  }
}
