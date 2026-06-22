import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { ContentStatus } from '@prisma/client';

export class FindAnimeQueryDto {
  @IsOptional()
  @IsString()
  cursor?: string; // id آخر عنصر من الصفحة السابقة

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  take?: number = 20;

  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  releaseYear?: number;

  @IsOptional()
  @IsString()
  genreSlug?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsIn(['newest', 'popular', 'rating', 'title'])
  sort?: 'newest' | 'popular' | 'rating' | 'title' = 'newest';
}

export class CreateAnimeDto {
  @IsString()
  slug: string;

  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  releaseYear?: number;

  @IsOptional()
  @IsString()
  studio?: string;
}

export class UpdateAnimeDto extends CreateAnimeDto {}

export class RecordWatchProgressDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  progressSeconds: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  durationSeconds?: number;

  @IsOptional()
  completed?: boolean;
}
