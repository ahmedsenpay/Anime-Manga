import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Site } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { AuthTokens } from './types/jwt-payload';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
  ) {}

  /**
   * يُنشئ حسابًا جديدًا ضمن الموقع (site) المُحلَّل من الطلب الحالي.
   * username وemail فريدان ضمن نطاق الموقع فقط (@@unique([siteId, ...])
   * في الـ schema) — نفس الإيميل يمكن أن يُستخدم بشكل مستقل تمامًا
   * على موقعين مختلفين، فالتحقق هنا يجب أن يكون siteId-scoped دائمًا.
   */
  async register(dto: RegisterDto, site: Site): Promise<AuthTokens> {
    const existing = await this.prisma.user.findFirst({
      where: {
        siteId: site.id,
        OR: [{ email: dto.email }, { username: dto.username }],
      },
    });

    if (existing) {
      const field = existing.email === dto.email ? 'email' : 'username';
      throw new ConflictException(`This ${field} is already in use on this site`);
    }

    const passwordHash = await this.passwordService.hash(dto.password);

    const user = await this.prisma.user.create({
      data: {
        siteId: site.id,
        username: dto.username,
        email: dto.email,
        passwordHash,
      },
    });

    // كل مستخدم جديد يبدأ بسجل XP — يبسّط استعلامات لوحة المستخدم
    // لاحقًا (لا حاجة لفحص null في كل مكان).
    await this.prisma.userXp.create({ data: { userId: user.id } });

    return this.tokenService.issueTokens(user);
  }

  async login(dto: LoginDto, site: Site): Promise<AuthTokens> {
    const user = await this.prisma.user.findUnique({
      where: { siteId_email: { siteId: site.id, email: dto.email } },
    });

    // رسالة خطأ موحّدة بغض النظر إن كان الإيميل غير موجود أو
    // كلمة المرور خاطئة — يمنع تسريب معلومة "هل هذا الإيميل مسجَّل".
    const invalidCredentials = new UnauthorizedException('Invalid email or password');

    if (!user) {
      throw invalidCredentials;
    }

    const passwordValid = await this.passwordService.verify(user.passwordHash, dto.password);
    if (!passwordValid) {
      throw invalidCredentials;
    }

    if (user.isBanned) {
      throw new UnauthorizedException('This account has been suspended');
    }

    return this.tokenService.issueTokens(user);
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    return this.tokenService.refresh(refreshToken);
  }

  async logout(userId: string, jti: string): Promise<void> {
    await this.tokenService.revoke(userId, jti);
  }

  async logoutAllDevices(userId: string): Promise<void> {
    await this.tokenService.revokeAllForUser(userId);
  }
}
