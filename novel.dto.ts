import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { ContentStatus } from '@prisma/client';

export class FindNovelQueryDto {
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

export class CreateNovelDto {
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
  @Type(() => Number)
  @IsInt()
  releaseYear?: number;
}

export class UpdateNovelDto extends CreateNovelDto {}

export class CreateNovelChapterDto {
  @Type(() => Number)
  @IsNumber()
  number: number;

  @IsOptional()
  @IsString()
  title?: string;

  @IsString()
  content: string;
}

export class UpdateNovelChapterDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  content?: string;
}

export class RecordReadProgressDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  scrollPercent: number; // progressValue بالـ schema يُستخدم هنا كنسبة 0-100

  @IsOptional()
  completed?: boolean;
}
