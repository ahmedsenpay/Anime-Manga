import { IngestionSource } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      ingestionSource?: IngestionSource;
    }
  }
}

export {};
