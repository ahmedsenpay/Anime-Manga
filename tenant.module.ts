import { Module } from '@nestjs/common';
import { TenantResolverService } from './tenant-resolver.service';

/**
 * Note: TenantMiddleware is NOT registered here as a provider for DI
 * into other modules — it's applied directly in AppModule.configure()
 * since Nest middleware is wired at the application level, not
 * resolved through the module's own providers array. This module
 * exists to export TenantResolverService for anywhere that needs
 * manual resolution (e.g. the admin module resolving a target site
 * that differs from the request's own host).
 */
@Module({
  providers: [TenantResolverService],
  exports: [TenantResolverService],
})
export class TenantModule {}
