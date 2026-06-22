import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * @Global() because almost every module in this app needs DB access.
 * Importing PrismaModule once in AppModule makes PrismaService
 * injectable everywhere without repeating the import.
 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
