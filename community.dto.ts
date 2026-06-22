import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ContentType, ListStatus } from '@prisma/client';

export class ContentRefDto {
  @IsEnum(ContentType)
  contentType: ContentType;

  @IsString()
  contentId: string;
}

export class SetListStatusDto extends ContentRefDto {
  @IsEnum(ListStatus)
  status: ListStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  score?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class CreateReviewDto extends ContentRefDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  rating: number;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  title?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(10000)
  body: string;

  @IsOptional()
  @IsBoolean()
  containsSpoilers?: boolean;
}

export class UpdateReviewDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  rating?: number;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  title?: string;

  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(10000)
  body?: string;

  @IsOptional()
  @IsBoolean()
  containsSpoilers?: boolean;
}

export class CreateCommentDto extends ContentRefDto {
  @IsOptional()
  @IsString()
  parentId?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  body: string;

  @IsOptional()
  @IsBoolean()
  containsSpoilers?: boolean;
}

export class UpdateCommentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(5000)
  body: string;

  @IsOptional()
  @IsBoolean()
  containsSpoilers?: boolean;
}

export class FindCommentsQueryDto extends ContentRefDto {
  @IsOptional()
  @IsString()
  cursor?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  take?: number = 20;
}
