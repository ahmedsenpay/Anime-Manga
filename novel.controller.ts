import { Body, Controller, Delete, Get, Param, ParseFloatPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Site, UserRole } from '@prisma/client';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { NovelService } from './novel.service';
import {
  CreateNovelChapterDto,
  CreateNovelDto,
  FindNovelQueryDto,
  UpdateNovelChapterDto,
  UpdateNovelDto,
} from './dto/novel.dto';

@Controller('novel')
@UseGuards(TenantGuard)
export class NovelController {
  constructor(private readonly novelService: NovelService) {}

  @Public()
  @Get()
  findAll(@CurrentSite('id') siteId: string, @Query() query: FindNovelQueryDto) {
    return this.novelService.findAll(siteId, query);
  }

  // نفس قاعدة ترتيب Anime/Manga: المسار الأكثر تحديدًا أولًا.
  @Public()
  @Get(':slug/chapters/:number')
  findChapter(
    @CurrentSite('id') siteId: string,
    @Param('slug') slug: string,
    @Param('number', ParseFloatPipe) number: number,
  ) {
    return this.novelService.findChapter(siteId, slug, number);
  }

  @Public()
  @Get(':slug')
  findOne(@CurrentSite('id') siteId: string, @Param('slug') slug: string) {
    return this.novelService.findBySlug(siteId, slug);
  }

  @Roles(UserRole.EDITOR, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Post()
  create(@CurrentSite() site: Site, @Body() dto: CreateNovelDto) {
    return this.novelService.create(site.id, dto);
  }

  @Roles(UserRole.EDITOR, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Patch(':id')
  update(@CurrentSite('id') siteId: string, @Param('id') id: string, @Body() dto: UpdateNovelDto) {
    return this.novelService.update(siteId, id, dto);
  }

  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Delete(':id')
  remove(@CurrentSite('id') siteId: string, @Param('id') id: string) {
    return this.novelService.remove(siteId, id);
  }

  // --- إدارة الفصول اليدوية (محررو اللوحة الإدارية، منفصل عن Ingestion) ---

  @Roles(UserRole.EDITOR, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Post(':id/chapters')
  createChapter(
    @CurrentSite('id') siteId: string,
    @Param('id') novelId: string,
    @Body() dto: CreateNovelChapterDto,
  ) {
    return this.novelService.createChapter(siteId, novelId, dto);
  }

  @Roles(UserRole.EDITOR, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Patch(':id/chapters/:chapterId')
  updateChapter(
    @CurrentSite('id') siteId: string,
    @Param('id') novelId: string,
    @Param('chapterId') chapterId: string,
    @Body() dto: UpdateNovelChapterDto,
  ) {
    return this.novelService.updateChapter(siteId, novelId, chapterId, dto);
  }
}
