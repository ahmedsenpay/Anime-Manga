import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import {
  Anime,
  ContentType,
  IngestionSource,
  IngestionStatus,
  Manga,
  Novel,
  Prisma,
  Site,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  ChapterInputDto,
  EpisodeInputDto,
  IngestContentDto,
  MediaAssetInputDto,
} from './dto/ingest-content.dto';

type IngestResult = Anime | Manga | Novel;

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Single entry point for ingesting one piece of content (anime,
   * manga, or novel) plus its child records (episodes/servers or
   * chapters/pages), from an authenticated, tenant-scoped partner
   * source. Wrapped in a transaction so a failure partway through
   * never leaves orphaned child records, and logged to
   * IngestionLog either way for audit/debugging.
   */
  async ingest(dto: IngestContentDto, site: Site, source: IngestionSource) {
    this.validateShapeForContentType(dto);

    const log = await this.prisma.ingestionLog.create({
      data: {
        sourceId: source.id,
        status: IngestionStatus.RUNNING,
        payloadSummary: this.summarizePayload(dto),
      },
    });

    try {
      const result = await this.prisma.$transaction(async (tx): Promise<IngestResult> => {
        switch (dto.contentType) {
          case ContentType.ANIME:
            return this.upsertAnime(tx, dto, site, source);
          case ContentType.MANGA:
            return this.upsertManga(tx, dto, site, source);
          case ContentType.NOVEL:
            return this.upsertNovel(tx, dto, site, source);
          default: {
            // Exhaustiveness check: if ContentType ever gains a member,
            // this becomes a compile error instead of a silent undefined.
            const _exhaustive: never = dto.contentType;
            throw new BadRequestException(`Unsupported contentType: ${_exhaustive}`);
          }
        }
      });

      await this.prisma.ingestionLog.update({
        where: { id: log.id },
        data: {
          status: IngestionStatus.SUCCESS,
          finishedAt: new Date(),
          animeId: dto.contentType === ContentType.ANIME ? result.id : undefined,
          mangaId: dto.contentType === ContentType.MANGA ? result.id : undefined,
          novelId: dto.contentType === ContentType.NOVEL ? result.id : undefined,
        },
      });

      return result;
    } catch (err) {
      this.logger.error(`Ingestion failed for source ${source.id}: ${(err as Error).message}`);
      await this.prisma.ingestionLog.update({
        where: { id: log.id },
        data: {
          status: IngestionStatus.FAILED,
          finishedAt: new Date(),
          errorMessage: (err as Error).message,
        },
      });
      throw err;
    }
  }

  // ------------------------------------------------------------------
  // Anime
  // ------------------------------------------------------------------

  private async upsertAnime(tx: Prisma.TransactionClient, dto: IngestContentDto, site: Site, source: IngestionSource) {
    const coverImage = dto.coverImage
      ? await this.upsertMediaAsset(tx, dto.coverImage, source)
      : undefined;

    const anime = await tx.anime.upsert({
      where: { siteId_slug: { siteId: site.id, slug: dto.slug } },
      create: {
        siteId: site.id,
        slug: dto.slug,
        title: dto.title,
        alternativeTitles: dto.alternativeTitles ?? [],
        description: dto.description,
        status: dto.status,
        releaseYear: dto.releaseYear,
        coverImageId: coverImage?.id,
      },
      update: {
        title: dto.title,
        alternativeTitles: dto.alternativeTitles ?? undefined,
        description: dto.description,
        status: dto.status,
        releaseYear: dto.releaseYear,
        coverImageId: coverImage?.id,
      },
    });

    await this.syncTaxonomy(tx, 'anime', anime.id, site.id, dto.genreSlugs, dto.tagSlugs);

    for (const episodeDto of dto.episodes ?? []) {
      await this.upsertEpisode(tx, anime.id, episodeDto, source);
    }

    return anime;
  }

  private async upsertEpisode(tx: Prisma.TransactionClient, animeId: string, dto: EpisodeInputDto, source: IngestionSource) {
    const thumbnail = dto.thumbnail
      ? await this.upsertMediaAsset(tx, dto.thumbnail, source)
      : undefined;

    const episode = await tx.episode.upsert({
      where: { animeId_number: { animeId, number: dto.number } },
      create: {
        animeId,
        number: dto.number,
        title: dto.title,
        synopsis: dto.synopsis,
        durationSeconds: dto.durationSeconds,
        releaseDate: dto.releaseDate ? new Date(dto.releaseDate) : undefined,
        thumbnailId: thumbnail?.id,
      },
      update: {
        title: dto.title,
        synopsis: dto.synopsis,
        durationSeconds: dto.durationSeconds,
        releaseDate: dto.releaseDate ? new Date(dto.releaseDate) : undefined,
        thumbnailId: thumbnail?.id,
      },
    });

    // Servers/subtitles are fully replaced on each sync rather than
    // diffed — partner feeds resend the full mirror list each time,
    // and this keeps stale/dead mirrors from accumulating silently.
    await tx.server.deleteMany({ where: { episodeId: episode.id } });
    for (const [index, serverDto] of (dto.servers ?? []).entries()) {
      const mediaAsset = await this.upsertMediaAsset(
        tx,
        { url: serverDto.url, mimeType: 'video', licenseType: source.licenseType },
        source,
        true, // skip dedupe — each server URL is distinct by construction
      );
      await tx.server.create({
        data: {
          episodeId: episode.id,
          serverName: serverDto.serverName,
          type: serverDto.type,
          url: serverDto.url,
          quality: serverDto.quality,
          language: serverDto.language,
          priority: serverDto.priority ?? index,
          mediaAssetId: mediaAsset.id,
        },
      });
    }

    await tx.subtitle.deleteMany({ where: { episodeId: episode.id } });
    if (dto.subtitles?.length) {
      await tx.subtitle.createMany({
        data: dto.subtitles.map((s) => ({
          episodeId: episode.id,
          language: s.language,
          label: s.label,
          url: s.url,
          isDefault: s.isDefault ?? false,
        })),
      });
    }

    return episode;
  }

  // ------------------------------------------------------------------
  // Manga
  // ------------------------------------------------------------------

  private async upsertManga(tx: Prisma.TransactionClient, dto: IngestContentDto, site: Site, source: IngestionSource) {
    const coverImage = dto.coverImage
      ? await this.upsertMediaAsset(tx, dto.coverImage, source)
      : undefined;

    const manga = await tx.manga.upsert({
      where: { siteId_slug: { siteId: site.id, slug: dto.slug } },
      create: {
        siteId: site.id,
        slug: dto.slug,
        title: dto.title,
        alternativeTitles: dto.alternativeTitles ?? [],
        description: dto.description,
        status: dto.status,
        releaseYear: dto.releaseYear,
        coverImageId: coverImage?.id,
      },
      update: {
        title: dto.title,
        alternativeTitles: dto.alternativeTitles ?? undefined,
        description: dto.description,
        status: dto.status,
        releaseYear: dto.releaseYear,
        coverImageId: coverImage?.id,
      },
    });

    await this.syncTaxonomy(tx, 'manga', manga.id, site.id, dto.genreSlugs, dto.tagSlugs);

    for (const chapterDto of dto.chapters ?? []) {
      await this.upsertMangaChapter(tx, manga.id, chapterDto, source);
    }

    return manga;
  }

  private async upsertMangaChapter(tx: Prisma.TransactionClient, mangaId: string, dto: ChapterInputDto, source: IngestionSource) {
    if (!dto.pages?.length) {
      throw new BadRequestException(`Manga chapter ${dto.number} has no pages`);
    }

    const chapter = await tx.mangaChapter.upsert({
      where: { mangaId_number: { mangaId, number: dto.number } },
      create: {
        mangaId,
        number: dto.number,
        title: dto.title,
        releaseDate: dto.releaseDate ? new Date(dto.releaseDate) : undefined,
      },
      update: {
        title: dto.title,
        releaseDate: dto.releaseDate ? new Date(dto.releaseDate) : undefined,
      },
    });

    await tx.mangaPage.deleteMany({ where: { chapterId: chapter.id } });
    for (const [index, pageAsset] of dto.pages.entries()) {
      const mediaAsset = await this.upsertMediaAsset(tx, pageAsset, source, true);
      await tx.mangaPage.create({
        data: {
          chapterId: chapter.id,
          pageNumber: index + 1,
          mediaAssetId: mediaAsset.id,
        },
      });
    }

    return chapter;
  }

  // ------------------------------------------------------------------
  // Novel
  // ------------------------------------------------------------------

  private async upsertNovel(tx: Prisma.TransactionClient, dto: IngestContentDto, site: Site, source: IngestionSource) {
    const coverImage = dto.coverImage
      ? await this.upsertMediaAsset(tx, dto.coverImage, source)
      : undefined;

    const novel = await tx.novel.upsert({
      where: { siteId_slug: { siteId: site.id, slug: dto.slug } },
      create: {
        siteId: site.id,
        slug: dto.slug,
        title: dto.title,
        alternativeTitles: dto.alternativeTitles ?? [],
        description: dto.description,
        status: dto.status,
        releaseYear: dto.releaseYear,
        coverImageId: coverImage?.id,
      },
      update: {
        title: dto.title,
        alternativeTitles: dto.alternativeTitles ?? undefined,
        description: dto.description,
        status: dto.status,
        releaseYear: dto.releaseYear,
        coverImageId: coverImage?.id,
      },
    });

    await this.syncTaxonomy(tx, 'novel', novel.id, site.id, dto.genreSlugs, dto.tagSlugs);

    for (const chapterDto of dto.chapters ?? []) {
      await this.upsertNovelChapter(tx, novel.id, chapterDto);
    }

    return novel;
  }

  private async upsertNovelChapter(tx: Prisma.TransactionClient, novelId: string, dto: ChapterInputDto) {
    if (!dto.content) {
      throw new BadRequestException(`Novel chapter ${dto.number} has no content body`);
    }

    return tx.novelChapter.upsert({
      where: { novelId_number: { novelId, number: dto.number } },
      create: {
        novelId,
        number: dto.number,
        title: dto.title,
        content: dto.content,
        wordCount: dto.content.split(/\s+/).filter(Boolean).length,
        releaseDate: dto.releaseDate ? new Date(dto.releaseDate) : undefined,
      },
      update: {
        title: dto.title,
        content: dto.content,
        wordCount: dto.content.split(/\s+/).filter(Boolean).length,
        releaseDate: dto.releaseDate ? new Date(dto.releaseDate) : undefined,
      },
    });
  }

  // ------------------------------------------------------------------
  // Shared helpers
  // ------------------------------------------------------------------

  /**
   * Every ingested image/video is recorded as a MediaAsset carrying
   * the license metadata declared by the partner feed — this is the
   * audit trail, not just a URL pass-through.
   */
  private async upsertMediaAsset(
    tx: Prisma.TransactionClient,
    dto: MediaAssetInputDto,
    source: IngestionSource,
    skipDedupe = false,
  ) {
    if (!skipDedupe) {
      const existing = await tx.mediaAsset.findFirst({ where: { url: dto.url } });
      if (existing) return existing;
    }

    return tx.mediaAsset.create({
      data: {
        url: dto.url,
        mimeType: dto.mimeType,
        width: dto.width,
        height: dto.height,
        licenseType: dto.licenseType,
        attribution: dto.attribution,
        licenseNotes: dto.licenseNotes,
        sourceId: source.id,
      },
    });
  }

  private async syncTaxonomy(
    tx: Prisma.TransactionClient,
    contentKind: 'anime' | 'manga' | 'novel',
    contentId: string,
    siteId: string,
    genreSlugs?: string[],
    tagSlugs?: string[],
  ) {
    if (genreSlugs?.length) {
      const genres = await tx.genre.findMany({ where: { siteId, slug: { in: genreSlugs } } });
      const linkModel = { anime: tx.animeGenre, manga: tx.mangaGenre, novel: tx.novelGenre }[contentKind];
      const idField = { anime: 'animeId', manga: 'mangaId', novel: 'novelId' }[contentKind];
      await (linkModel as any).deleteMany({ where: { [idField]: contentId } });
      if (genres.length) {
        await (linkModel as any).createMany({
          data: genres.map((g) => ({ [idField]: contentId, genreId: g.id })),
          skipDuplicates: true,
        });
      }
    }

    if (tagSlugs?.length) {
      const tags = await tx.tag.findMany({ where: { siteId, slug: { in: tagSlugs } } });
      const linkModel = { anime: tx.animeTag, manga: tx.mangaTag, novel: tx.novelTag }[contentKind];
      const idField = { anime: 'animeId', manga: 'mangaId', novel: 'novelId' }[contentKind];
      await (linkModel as any).deleteMany({ where: { [idField]: contentId } });
      if (tags.length) {
        await (linkModel as any).createMany({
          data: tags.map((t) => ({ [idField]: contentId, tagId: t.id })),
          skipDuplicates: true,
        });
      }
    }
  }

  private validateShapeForContentType(dto: IngestContentDto) {
    if (dto.contentType === ContentType.ANIME && dto.chapters?.length) {
      throw new BadRequestException('contentType ANIME must not include "chapters" — use "episodes"');
    }
    if ((dto.contentType === ContentType.MANGA || dto.contentType === ContentType.NOVEL) && dto.episodes?.length) {
      throw new BadRequestException(`contentType ${dto.contentType} must not include "episodes" — use "chapters"`);
    }
    if (dto.contentType === ContentType.MANGA) {
      for (const ch of dto.chapters ?? []) {
        if (!ch.pages?.length) {
          throw new BadRequestException(`Manga chapter ${ch.number} must include "pages"`);
        }
      }
    }
    if (dto.contentType === ContentType.NOVEL) {
      for (const ch of dto.chapters ?? []) {
        if (!ch.content) {
          throw new BadRequestException(`Novel chapter ${ch.number} must include "content"`);
        }
      }
    }
  }

  /** Keeps the IngestionLog row small and free of full raw payload bodies. */
  private summarizePayload(dto: IngestContentDto) {
    return {
      contentType: dto.contentType,
      slug: dto.slug,
      title: dto.title,
      episodeCount: dto.episodes?.length ?? 0,
      chapterCount: dto.chapters?.length ?? 0,
    };
  }
}
