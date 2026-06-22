import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import '../../tenant/types/request-with-site';

/**
 * Authenticates an inbound ingestion request against the
 * IngestionSource table by API key, and confirms that source belongs
 * to the same tenant as the resolved request site (a partner key for
 * Site A must never be usable to write content into Site B).
 *
 * The raw key is never stored — only its SHA-256 hash, compared in
 * constant time to avoid timing side-channels on key guessing.
 *
 * Attaches the matched IngestionSource to `req.ingestionSource` for
 * the controller/service to use.
 */
@Injectable()
export class IngestionApiKeyGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const apiKey = this.extractApiKey(request);

    if (!apiKey) {
      throw new UnauthorizedException('Missing X-Api-Key header');
    }
    if (!request.site) {
      // TenantMiddleware should have already run and rejected unresolved
      // sites — this is a belt-and-braces check, not the primary guard.
      throw new UnauthorizedException('Site context not resolved');
    }

    const apiKeyHash = this.hashKey(apiKey);

    const source = await this.prisma.ingestionSource.findUnique({
      where: { apiKeyHash },
    });

    if (!source || !this.safeCompare(source.apiKeyHash, apiKeyHash)) {
      throw new UnauthorizedException('Invalid API key');
    }

    if (!source.isActive) {
      throw new UnauthorizedException('This ingestion source has been deactivated');
    }

    if (source.siteId !== request.site.id) {
      // Prevents a key issued for one tenant being used against another,
      // even if somehow guessed/leaked.
      throw new UnauthorizedException('API key does not belong to this site');
    }

    request.ingestionSource = source;
    return true;
  }

  private extractApiKey(request: any): string | undefined {
    const header = request.headers['x-api-key'];
    return Array.isArray(header) ? header[0] : header;
  }

  private hashKey(key: string): string {
    return createHash('sha256').update(key).digest('hex');
  }

  private safeCompare(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  }
}
