import { CanActivate, ExecutionContext, Injectable, InternalServerErrorException } from '@nestjs/common';
import '../../modules/tenant/types/request-with-site';

/**
 * Defense-in-depth check that `req.site` was actually populated by
 * TenantMiddleware before a guarded route handler runs. Under normal
 * operation TenantMiddleware already rejects unresolvable requests,
 * so this should never trigger — if it does, it means the middleware
 * was bypassed (e.g. misconfigured route ordering), which is a server
 * misconfiguration, not a client error.
 *
 * Apply with @UseGuards(TenantGuard) on modules that must never run
 * without confirmed tenant context (ingestion, admin-facing routes).
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    if (!request.site) {
      throw new InternalServerErrorException(
        'Tenant context missing — TenantMiddleware did not run for this route',
      );
    }

    return true;
  }
}
