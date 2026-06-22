import { Site } from '@prisma/client';

/**
 * Augments Express's Request type so `req.site` is recognized
 * throughout the app once TenantMiddleware has run. Avoids `any`
 * casts in every controller/guard that reads the resolved tenant.
 */
declare global {
  namespace Express {
    interface Request {
      site?: Site;
    }
  }
}

export {};
