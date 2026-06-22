import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { Site } from '@prisma/client';
import { Public } from '../auth/decorators/public.decorator';
import { IngestionApiKeyGuard } from './guards/ingestion-api-key.guard';
import { IngestionService } from './ingestion.service';
import { IngestContentDto } from './dto/ingest-content.dto';
import './types/request-with-source';

/**
 * Authenticated content ingestion endpoint for licensed partner
 * feeds and internal publishing tools.
 *
 * Auth model (both required):
 *   1. Tenant resolution (TenantMiddleware, runs globally) — which site.
 *   2. X-Api-Key header (IngestionApiKeyGuard) — which licensed source,
 *      and that source must belong to the resolved site.
 *
 * @Public() disables the global JwtAuthGuard for this controller —
 * partner feeds authenticate via X-Api-Key, never a user JWT.
 * IngestionApiKeyGuard is the real auth check here, not a relaxation.
 *
 * POST /ingestion/content
 *   X-Site-Id: <site id>      (or rely on Host/X-Site-Domain)
 *   X-Api-Key: <partner key>
 *   Body: IngestContentDto
 */
@Controller('ingestion')
@Public()
@UseGuards(TenantGuard, IngestionApiKeyGuard)
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Post('content')
  @HttpCode(HttpStatus.OK)
  async ingestContent(
    @Body() dto: IngestContentDto,
    @CurrentSite() site: Site,
    @Req() req: Request,
  ) {
    const result = await this.ingestionService.ingest(dto, site, req.ingestionSource!);
    return {
      success: true,
      contentType: dto.contentType,
      id: result.id,
      slug: result.slug,
    };
  }
}
