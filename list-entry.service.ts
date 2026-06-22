import { Injectable } from '@nestjs/common';
import { ListStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ContentResolverService } from './utils/content-resolver.service';
import { SetListStatusDto } from './dto/community.dto';

@Injectable()
export class ListEntryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentResolver: ContentResolverService,
  ) {}

  /**
   * upsert على حالة القائمة (Watching/Completed/Dropped...) لقطعة
   * محتوى واحدة. status=null ضمنيًا غير مسموح بالـ DTO (status
   * إجباري) — لإزالة عنصر من كل القوائم يُستخدم remove() صراحة،
   * بدل تحميل "حالة فارغة" معنى الحذف.
   */
  async setStatus(userId: string, siteId: string, dto: SetListStatusDto) {
    const ref = await this.contentResolver.resolve(siteId, dto.contentType, dto.contentId);
    const uniqueWhere = this.buildUniqueWhere(userId, ref);

    const existing = await this.prisma.listEntry.findFirst({ where: uniqueWhere });

    if (existing) {
      return this.prisma.listEntry.update({
        where: { id: existing.id },
        data: { status: dto.status, score: dto.score, notes: dto.notes },
      });
    }

    return this.prisma.listEntry.create({
      data: { userId, status: dto.status, score: dto.score, notes: dto.notes, ...ref },
    });
  }

  async remove(userId: string, siteId: string, contentType: SetListStatusDto['contentType'], contentId: string) {
    const ref = await this.contentResolver.resolve(siteId, contentType, contentId);
    const uniqueWhere = this.buildUniqueWhere(userId, ref);
    const existing = await this.prisma.listEntry.findFirst({ where: uniqueWhere });
    if (existing) {
      await this.prisma.listEntry.delete({ where: { id: existing.id } });
    }
  }

  async findAllForUser(userId: string, status?: ListStatus) {
    return this.prisma.listEntry.findMany({
      where: { userId, status },
      orderBy: { updatedAt: 'desc' },
      include: {
        anime: { select: { id: true, slug: true, title: true, coverImage: true, status: true } },
        manga: { select: { id: true, slug: true, title: true, coverImage: true, status: true } },
        novel: { select: { id: true, slug: true, title: true, coverImage: true, status: true } },
      },
    });
  }

  private buildUniqueWhere(userId: string, ref: { animeId?: string; mangaId?: string; novelId?: string }) {
    if (ref.animeId) return { userId, animeId: ref.animeId };
    if (ref.mangaId) return { userId, mangaId: ref.mangaId };
    return { userId, novelId: ref.novelId };
  }
}
