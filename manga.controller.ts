import { Body, Controller, Delete, Get, Param, ParseFloatPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Site, UserRole } from '@prisma/client';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { MangaService } from './manga.service';
import { CreateMangaDto, FindMangaQueryDto, UpdateMangaDto } from './dto/manga.dto';

@Controller('manga')
@UseGuards(TenantGuard)
export class MangaController {
  constructor(private readonly mangaService: MangaService) {}

  @Public()
  @Get()
  findAll(@CurrentSite('id') siteId: string, @Query() query: FindMangaQueryDto) {
    return this.mangaService.findAll(siteId, query);
  }

  // مسار الفصل (chapters/:number) مُعرَّف قبل المسار العام (:slug)
  // عمدًا — Nest يطابق الراوتات بترتيب التعريف، فلو عُكس الترتيب
  // سيبتلع ":slug" كل الطلبات قبل وصولها لهذا الراوت الأكثر تحديدًا.
  @Public()
  @Get(':slug/chapters/:number')
  findChapter(
    @CurrentSite('id') siteId: string,
    @Param('slug') slug: string,
    @Param('number', ParseFloatPipe) number: number,
  ) {
    return this.mangaService.findChapter(siteId, slug, number);
  }

  @Public()
  @Get(':slug')
  findOne(@CurrentSite('id') siteId: string, @Param('slug') slug: string) {
    return this.mangaService.findBySlug(siteId, slug);
  }

  @Roles(UserRole.EDITOR, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Post()
  create(@CurrentSite() site: Site, @Body() dto: CreateMangaDto) {
    return this.mangaService.create(site.id, dto);
  }

  @Roles(UserRole.EDITOR, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Patch(':id')
  update(@CurrentSite('id') siteId: string, @Param('id') id: string, @Body() dto: UpdateMangaDto) {
    return this.mangaService.update(siteId, id, dto);
  }

  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Delete(':id')
  remove(@CurrentSite('id') siteId: string, @Param('id') id: string) {
    return this.mangaService.remove(siteId, id);
  }
}
