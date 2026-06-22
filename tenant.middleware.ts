import { Injectable, NestMiddleware, NotFoundException, ServiceUnavailableException, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { TenantResolverService } from './tenant-resolver.service';
import '../tenant/types/request-with-site';

/**
 * Resolves the tenant Site for every inbound request and attaches it
 * as `req.site`, before routing/guards run. This is middleware
 * rather than a guard because tenant context is a cross-cutting
 * concern needed by auth, logging, and virtually every module — not
 * a route-specific authorization check.
 *
 * Requests that don't resolve to a known, active site are rejected
 * here rather than letting each controller re-check.
 */
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  private readonly logger = new Logger(TenantMiddleware.name);

  constructor(private readonly tenantResolver: TenantResolverService) {}

  async use(req: Request, res: Response, next: NextFunction) {
    // Health checks and internal ops endpoints don't carry tenant context.
    if (this.isExemptPath(req.path)) {
      return next();
    }

    let site;
    try {
      site = await this.tenantResolver.resolveFromRequest(req.headers as Record<string, string | string[] | undefined>);
    } catch (err) {
      this.logger.error(`Tenant resolution failed: ${(err as Error).message}`);
      throw new ServiceUnavailableException('Unable to resolve site context');
    }

    if (!site) {
      throw new NotFoundException('No site matches this domain or X-Site-Id/X-Site-Domain header');
    }

    if (!site.isActive) {
      throw new NotFoundException('This site is not currently active');
    }

    req.site = site;
    next();
  }

  private isExemptPath(path: string): boolean {
    return path.startsWith('/health') || path.startsWith('/metrics');
  }
}
