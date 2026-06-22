import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  ValidateNested,
} from 'class-validator';
import { ContentStatus, ContentType, LicenseType, VideoServerType } from '@prisma/client';

/**
 * Payload shape that a licensed partner feed POSTs to the ingestion
 * endpoint. Deliberately explicit and strict (whitelist validation,
 * no unknown properties) rather than "accept anything and figure it
 * out" — every field maps directly to a known, licensed schema
 * column. There is no dynamic-selector / arbitrary-scrape-payload
 * concept here, by design.
 */

export class MediaAssetInputDto {
  @IsUrl({ require_protocol: true })
  url: string;

  @IsString()
  @IsNotEmpty()
  mimeType: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  width?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  height?: number;

  @IsEnum(LicenseType)
  licenseType: LicenseType;

  @IsOptional()
  @IsString()
  attribution?: string;

  @IsOptional()
  @IsString()
  licenseNotes?: string;
}

export class ServerInputDto {
  @IsString()
  @IsNotEmpty()
  serverName: string;

  @IsEnum(VideoServerType)
  type: VideoServerType;

  @IsUrl({ require_protocol: true })
  url: string;

  @IsOptional()
  @IsString()
  quality?: string;

  @IsOptional()
  @IsString()
  language?: string;

  @IsOptional()
  @IsInt()
  priority?: number;
}

export class SubtitleInputDto {
  @IsString()
  @IsNotEmpty()
  language: string;

  @IsString()
  @IsNotEmpty()
  label: string;

  @IsUrl({ require_protocol: true })
  url: string;

  @IsOptional()
  isDefault?: boolean;
}

export class EpisodeInputDto {
  @IsNumber()
  number: number;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  synopsis?: string;

  @IsOptional()
  @IsInt()
  durationSeconds?: number;

  @IsOptional()
  @IsISO8601()
  releaseDate?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => MediaAssetInputDto)
  thumbnail?: MediaAssetInputDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ServerInputDto)
  servers: ServerInputDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SubtitleInputDto)
  subtitles?: SubtitleInputDto[];
}

export class ChapterInputDto {
  @IsNumber()
  number: number;

  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsISO8601()
  releaseDate?: string;

  // Manga: ordered array of page images.
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MediaAssetInputDto)
  pages?: MediaAssetInputDto[];

  // Novel: body text content.
  @IsOptional()
  @IsString()
  content?: string;
}

/**
 * Top-level ingestion payload. `contentType` discriminates which of
 * episodes/chapters is expected and validated against in the service
 * layer (class-validator can't easily express "this array is only
 * valid when contentType=ANIME" declaratively, so that's enforced in
 * IngestionService).
 */
export class IngestContentDto {
  @IsEnum(ContentType)
  contentType: ContentType;

  @IsString()
  @IsNotEmpty()
  slug: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  alternativeTitles?: string[];

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;

  @IsOptional()
  @IsInt()
  releaseYear?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => MediaAssetInputDto)
  coverImage?: MediaAssetInputDto;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  genreSlugs?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tagSlugs?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EpisodeInputDto)
  episodes?: EpisodeInputDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChapterInputDto)
  chapters?: ChapterInputDto[];
}
