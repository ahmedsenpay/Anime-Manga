import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { JwtAccessPayload } from '../types/jwt-payload';
import '../types/request-with-user';

/**
 * يحقن الـ JwtAccessPayload (sub, siteId, role) المُستخرج من التوكن
 * مباشرة في معامل الـ controller method.
 *
 *   @Get('me')
 *   getProfile(@CurrentUser() user: JwtAccessPayload) { ... }
 *
 *   @Get('me')
 *   getUserId(@CurrentUser('sub') userId: string) { ... }
 */
export const CurrentUser = createParamDecorator(
  (field: keyof JwtAccessPayload | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user: JwtAccessPayload | undefined = request.user;
    return field && user ? user[field] : user;
  },
);
