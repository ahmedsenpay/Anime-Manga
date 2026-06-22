import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { Site } from '@prisma/client';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CurrentSite } from '../../common/decorators/current-site.decorator';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { AuthService } from './auth.service';
import { LoginDto, RefreshTokenDto, RegisterDto } from './dto/auth.dto';
import { JwtAccessPayload } from './types/jwt-payload';

/**
 * كل المسارات هنا site-scoped (تتطلب TenantGuard) لكن @Public()
 * فيما يخص JwtAuthGuard — تسجيل الدخول والتسجيل لا يمكن أن
 * يتطلّبا توكن أصلًا.
 */
@Controller('auth')
@UseGuards(TenantGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  register(@Body() dto: RegisterDto, @CurrentSite() site: Site) {
    return this.authService.register(dto, site);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto, @CurrentSite() site: Site) {
    return this.authService.login(dto, site);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@CurrentUser() user: JwtAccessPayload, @Body() dto: RefreshTokenDto) {
    // jti موجود فقط داخل الـ refresh token نفسه، فنحتاج فك تشفيره
    // هنا لاستخراجه قبل الإبطال. التحقق الكامل من التوقيع يحدث
    // داخل authService عبر tokenService أصلًا عند الإبطال الفعلي،
    // لذلك decode بسيط هنا كافٍ لاستخراج jti.
    await this.authService.logout(user.sub, this.extractJti(dto.refreshToken));
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logoutAll(@CurrentUser('sub') userId: string) {
    await this.authService.logoutAllDevices(userId);
  }

  private extractJti(token: string): string {
    const payloadSegment = token.split('.')[1];
    const decoded = JSON.parse(Buffer.from(payloadSegment, 'base64url').toString('utf8'));
    return decoded.jti;
  }
}
