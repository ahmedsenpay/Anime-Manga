import { Injectable, Logger } from '@nestjs/common';
import { Site } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

const CACHE_TTL_SECONDS = 300; // 5 min — sites change rarely, safe to cache aggressively
const CACHE_KEY_PREFIX = 'tenant:site';

/**
 * Resolves an inbound request to a Site record, by subdomain or by
 * explicit header. Backed by Redis so the hot path (every request)
 * doesn't hit Postgres for what is effectively static config data.
 *
 * Resolution order:
 *   1. X-Site-Id header        — exact id match, used by admin app / server-to-server calls
 *   2. X-Site-Domain header    — exact domain match, used in local dev / explicit overrides
 *   3. Host header subdomain   — production default for the public site
 */
@Injectable()
export class TenantResolverService {
  private readonly logger = new Logger(TenantResolverService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async resolveFromRequest(headers: Record<string, string | string[] | undefined>): Promise<Site | null> {
    const siteIdHeader = this.firstHeaderValue(headers['x-site-id']);
    if (siteIdHeader) {
      return this.resolveById(siteIdHeader);
    }

    const siteDomainHeader = this.firstHeaderValue(headers['x-site-domain']);
    if (siteDomainHeader) {
      return this.resolveByDomain(siteDomainHeader);
    }

    const host = this.firstHeaderValue(headers['host']);
    if (host) {
      return this.resolveByDomain(this.normalizeHost(host));
    }

    return null;
  }

  async resolveById(siteId: string): Promise<Site | null> {
    const cacheKey = `${CACHE_KEY_PREFIX}:id:${siteId}`;
    const cached = await this.redis.getJson<Site>(cacheKey);
    if (cached) return cached;

    const site = await this.prisma.site.findUnique({ where: { id: siteId } });
    if (site) {
      await this.redis.setJson(cacheKey, site, CACHE_TTL_SECONDS);
    }
    return site;
  }

  async resolveByDomain(domain: string): Promise<Site | null> {
    const cacheKey = `${CACHE_KEY_PREFIX}:domain:${domain}`;
    const cached = await this.redis.getJson<Site>(cacheKey);
    if (cached) return cached;

    const site = await this.prisma.site.findUnique({ where: { domain } });
    if (site) {
      await this.redis.setJson(cacheKey, site, CACHE_TTL_SECONDS);
    } else {
      this.logger.warn(`No site found for domain "${domain}"`);
    }
    return site;
  }

  /** Invalidate cached entries for a site — call this from the admin
   *  module whenever a Site record (domain, isActive, etc.) is updated. */
  async invalidate(site: Pick<Site, 'id' | 'domain'>): Promise<void> {
    await Promise.all([
      this.redis.del(`${CACHE_KEY_PREFIX}:id:${site.id}`),
      this.redis.del(`${CACHE_KEY_PREFIX}:domain:${site.domain}`),
    ]);
  }

  private firstHeaderValue(value: string | string[] | undefined): string | undefined {
    if (Array.isArray(value)) return value[0];
    return value;
  }

  /** Strips port (":3000") so local dev / non-standard ports still resolve. */
  private normalizeHost(host: string): string {
    return host.split(':')[0].toLowerCase();
  }
}
