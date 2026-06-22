import { Injectable, NotFoundException } from '@nestjs/common';
import { ContentType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Bookmark وListEntry وReview وComment تشترك جميعًا بنفس نمط
 * التمييز: contentType + ثلاثة حقول FK اختيارية (animeId/mangaId/
 * novelId)، فقط واحد منها يكون مُعبّأ فعليًا. هذه الخدمة توحّد
 * منطق "تحقق من وجود هذا المحتوى على هذا الموقع، ثم أرجع شكل
 * { contentType, animeId?, mangaId?, novelId? } الجاهز للحفظ"
 * بدل تكرار نفس الـ switch أربع مرات في أربع خدمات مختلفة.
 */
@Injectable()
export class ContentResolverService {
  constructor(private readonly prisma: PrismaService) {}

  async resolve(
    siteId: string,
    contentType: ContentType,
    contentId: string,
  ): Promise<{ contentType: ContentType; animeId?: string; mangaId?: string; novelId?: string }> {
    switch (contentType) {
      case ContentType.ANIME: {
        const anime = await this.prisma.anime.findUnique({
          where: { id: contentId },
          select: { siteId: true },
        });
        if (!anime || anime.siteId !== siteId) {
          throw new NotFoundException('Anime not found on this site');
        }
        return { contentType, animeId: contentId };
      }
      case ContentType.MANGA: {
        const manga = await this.prisma.manga.findUnique({
          where: { id: contentId },
          select: { siteId: true },
        });
        if (!manga || manga.siteId !== siteId) {
          throw new NotFoundException('Manga not found on this site');
        }
        return { contentType, mangaId: contentId };
      }
      case ContentType.NOVEL: {
        const novel = await this.prisma.novel.findUnique({
          where: { id: contentId },
          select: { siteId: true },
        });
        if (!novel || novel.siteId !== siteId) {
          throw new NotFoundException('Novel not found on this site');
        }
        return { contentType, novelId: contentId };
      }
      default: {
        const _exhaustive: never = contentType;
        throw new NotFoundException(`Unsupported contentType: ${_exhaustive}`);
      }
    }
  }
}
