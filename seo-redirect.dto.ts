import { IsEnum, IsIn, IsOptional, IsString, Matches } from 'class-validator';
import { ContentType } from '@prisma/client';

export class CreateSeoRedirectDto {
  @IsString()
  @Matches(/^\//, { message: 'oldPath must start with /' })
  oldPath: string;

  @IsString()
  @Matches(/^\//, { message: 'newPath must start with /' })
  newPath: string;

  @IsOptional()
  @IsEnum(ContentType)
  contentType?: ContentType;

  @IsOptional()
  @IsIn([301, 302, 307, 308])
  statusCode?: number;
}

export class BulkCreateSeoRedirectDto {
  redirects: CreateSeoRedirectDto[];
}
