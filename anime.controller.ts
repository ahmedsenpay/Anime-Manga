import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseFloatPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Site, UserRole } from '@prisma/client';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AnimeService } from './anime.service';
import { CreateAnimeDto, FindAnimeQueryDto, UpdateAnimeDto } from './dto/anime.dto';

@Controller('anime')
@UseGuards(TenantGuard)
export class AnimeController {
  constructor(private readonly animeService: AnimeService) {}

  @Public()
  @Get()
  findAll(@CurrentSite('id') siteId: string, @Query() query: FindAnimeQueryDto) {
    return this.animeService.findAll(siteId, query);
  }

  @Public()
  @Get(':slug/episodes/:number')
  findEpisode(
    @CurrentSite('id') siteId: string,
    @Param('slug') slug: string,
    @Param('number', ParseFloatPipe) number: number,
  ) {
    return this.animeService.findEpisode(siteId, slug, number);
  }

  @Public()
  @Get(':slug')
  findOne(@CurrentSite('id') siteId: string, @Param('slug') slug: string) {
    return this.animeService.findBySlug(siteId, slug);
  }

  @Roles(UserRole.EDITOR, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Post()
  create(@CurrentSite() site: Site, @Body() dto: CreateAnimeDto) {
    return this.animeService.create(site.id, dto);
  }

  @Roles(UserRole.EDITOR, UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Patch(':id')
  update(@CurrentSite('id') siteId: string, @Param('id') id: string, @Body() dto: UpdateAnimeDto) {
    return this.animeService.update(siteId, id, dto);
  }

  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  @Delete(':id')
  remove(@CurrentSite('id') siteId: string, @Param('id') id: string) {
    return this.animeService.remove(siteId, id);
  }
}
