import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { ContentStatus } from '@prisma/client';

export class FindMangaQueryDto {
  @IsOptional()
  @IsString()
  cursor?: string;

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
  @IsString()
  genreSlug?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsIn(['newest', 'popular', 'rating', 'title'])
  sort?: 'newest' | 'popular' | 'rating' | 'title' = 'newest';
}

export class CreateMangaDto {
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
  @IsString()
  author?: string;

  @IsOptional()
  @IsString()
  artist?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  releaseYear?: number;
}

export class UpdateMangaDto extends CreateMangaDto {}

export class RecordReadProgressDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  pageNumber: number;

  @IsOptional()
  completed?: boolean;
}
