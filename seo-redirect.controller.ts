import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { Site, UserRole } from '@prisma/client';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { SeoRedirectService } from './seo-redirect.service';
import { BulkCreateSeoRedirectDto, CreateSeoRedirectDto } from './dto/seo-redirect.dto';

@Controller('seo-redirects')
@UseGuards(TenantGuard)
export class SeoRedirectController {
  constructor(private readonly seoRedirectService: SeoRedirectService) {}

  /**
   * نقطة البحث الحرجة للأداء — يستدعيها Next.js Edge Middleware
   * بكل طلب صفحة محتمل أن يكون رابطًا قديمًا. @Public() لأن
   * الـ middleware نفسه ليس "مستخدمًا مسجَّلًا"، وسرعة الاستجابة
   * هنا أولوية مطلقة (لا تحقق صلاحيات إضافي على هذا المسار).
   *
   * ملاحظة ترتيب: "lookup" مسار ثابت معرَّف هنا قبل أي راوت
   * GET ديناميكي مستقبلي (مثل GET :id لو أُضيف لاحقًا) — لو أُضيف
   * GET :id بدون وضعه بعد "lookup" بالترتيب، سيبتلع "lookup" نفسها
   * كقيمة لـ :id. نفس قاعدة ترتيب الراوتات المُطبَّقة بكل وحدة
   * محتوى سابقة بالمشروع.
   */
  @Public()
  @Get('lookup')
  lookup(@CurrentSite('id') siteId: string, @Query('path') path: string) {
    return this.seoRedirectService.lookup(siteId, path);
  }

  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Get()
  findAll(@CurrentSite('id') siteId: string, @Query('cursor') cursor?: string) {
    return this.seoRedirectService.findAll(siteId, cursor);
  }

  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Post()
  create(@CurrentSite() site: Site, @Body() dto: CreateSeoRedirectDto) {
    return this.seoRedirectService.create(site.id, dto);
  }

  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Post('bulk')
  bulkCreate(@CurrentSite() site: Site, @Body() dto: BulkCreateSeoRedirectDto) {
    return this.seoRedirectService.bulkCreate(site.id, dto);
  }

  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Delete(':id')
  remove(@CurrentSite('id') siteId: string, @Param('id') id: string) {
    return this.seoRedirectService.remove(siteId, id);
  }
}
