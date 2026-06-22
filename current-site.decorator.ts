import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Site } from '@prisma/client';
import '../../tenant/types/request-with-site';

/**
 * Injects the tenant Site resolved by TenantMiddleware directly into
 * a controller method param.
 *
 *   @Get()
 *   findAll(@CurrentSite() site: Site) { ... }
 *
 * Optionally pull a single field: @CurrentSite('id') siteId: string
 */
export const CurrentSite = createParamDecorator(
  (field: keyof Site | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const site: Site | undefined = request.site;
    return field && site ? site[field] : site;
  },
);
