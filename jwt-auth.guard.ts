import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { JwtAccessPayload } from '../types/jwt-payload';
import '../types/request-with-user';
import '../../tenant/types/request-with-site';

/**
 * يتحقق من Authorization: Bearer <accessToken> على كل راوت، ما عدا
 * المسارات المُعلّمة بـ @Public(). يُسجَّل كـ APP_GUARD عالمي في
 * AuthModule حتى يكون الأمان "مُفعّل افتراضيًا" — أي راوت جديد
 * يُضاف بدون تفكير يبقى محميًا تلقائيًا.
 *
 * يتحقق أيضًا أن siteId المُشفّر داخل التوكن يطابق req.site الحالي
 * (المُحلّل من TenantMiddleware) — توكن صادر لمستخدم في موقع A
 * لا يصلح أبدًا للوصول عبر موقع B، حتى لو كان نفس قاعدة البيانات.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Missing bearer token');
    }

    let payload: JwtAccessPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtAccessPayload>(token, {
        secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (payload.type !== 'access') {
      throw new UnauthorizedException('Token is not an access token');
    }

    if (request.site && payload.siteId !== request.site.id) {
      throw new UnauthorizedException('Token does not belong to this site');
    }

    request.user = payload;
    return true;
  }

  private extractToken(request: any): string | undefined {
    const header: string | undefined = request.headers['authorization'];
    if (!header?.startsWith('Bearer ')) return undefined;
    return header.slice('Bearer '.length).trim();
  }
}
