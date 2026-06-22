import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID, createHash } from 'crypto';
import { User } from '@prisma/client';
import { RedisService } from '../redis/redis.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthTokens, JwtAccessPayload, JwtRefreshPayload } from './types/jwt-payload';

const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 أيام
const ACCESS_TOKEN_TTL_SECONDS = 60 * 15; // 15 دقيقة
const REFRESH_KEY_PREFIX = 'auth:refresh';

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * يُصدر زوج access/refresh جديد لمستخدم بعد تسجيل دخول ناجح أو
   * تسجيل حساب جديد. يخزّن hash الـ refresh token في Redis (مفتاحه
   * jti فريد) لإمكانية الإبطال الفوري لاحقًا دون انتظار انتهاء
   * صلاحيته الطبيعية.
   */
  async issueTokens(user: Pick<User, 'id' | 'siteId' | 'role'>): Promise<AuthTokens> {
    const accessPayload: JwtAccessPayload = {
      sub: user.id,
      siteId: user.siteId,
      role: user.role,
      type: 'access',
    };

    const jti = randomUUID();
    const refreshPayload: JwtRefreshPayload = {
      sub: user.id,
      siteId: user.siteId,
      jti,
      type: 'refresh',
    };

    const accessToken = await this.jwtService.signAsync(accessPayload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    });

    const refreshToken = await this.jwtService.signAsync(refreshPayload, {
      secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: REFRESH_TOKEN_TTL_SECONDS,
    });

    await this.redis.set(
      this.refreshKey(user.id, jti),
      this.hashToken(refreshToken),
      REFRESH_TOKEN_TTL_SECONDS,
    );

    return { accessToken, refreshToken, expiresIn: ACCESS_TOKEN_TTL_SECONDS };
  }

  /**
   * يتحقق من refresh token، يتأكد أنه غير مُبطَل (موجود فعليًا في
   * Redis ومطابق للـ hash المخزَّن)، ثم يُبطله فورًا (rotation) قبل
   * إصدار زوج جديد — يمنع إعادة استخدام نفس refresh token مرتين.
   */
  async refresh(refreshToken: string): Promise<AuthTokens> {
    let payload: JwtRefreshPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtRefreshPayload>(refreshToken, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Token is not a refresh token');
    }

    const key = this.refreshKey(payload.sub, payload.jti);
    const storedHash = await this.redis.get(key);

    if (!storedHash || storedHash !== this.hashToken(refreshToken)) {
      // التوكن إما مُستخدم مسبقًا (إعادة استخدام مشبوهة) أو مُبطَل يدويًا
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    // rotation: إبطال فوري قبل إصدار الزوج الجديد
    await this.redis.del(key);

    // يُعاد جلب المستخدم من DB (لا نثق بـ payload القديم للدور) —
    // هذا يضمن أن أي تغيير صلاحيات أو حظر حساب منذ آخر دخول
    // ينعكس فورًا في access token الجديد، ويمنع أيضًا تجديد توكن
    // لحساب محذوف أو محظور.
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.isBanned) {
      throw new UnauthorizedException('Account is no longer active');
    }

    return this.issueTokens(user);
  }

  /** يُبطل refresh token واحد محدد (تسجيل خروج من جهاز واحد). */
  async revoke(userId: string, jti: string): Promise<void> {
    await this.redis.del(this.refreshKey(userId, jti));
  }

  /**
   * يُبطل كل refresh tokens الخاصة بمستخدم (تسجيل خروج من كل
   * الأجهزة، أو عند الاشتباه باختراق الحساب).
   */
  async revokeAllForUser(userId: string): Promise<void> {
    const client = this.redis.getClient();
    const pattern = `${REFRESH_KEY_PREFIX}:${userId}:*`;
    const keys = await client.keys(pattern);
    if (keys.length) {
      await client.del(...keys);
    }
  }

  private refreshKey(userId: string, jti: string): string {
    return `${REFRESH_KEY_PREFIX}:${userId}:${jti}`;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
