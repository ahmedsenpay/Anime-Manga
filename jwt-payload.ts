import { UserRole } from '@prisma/client';

/** Claims مُشفّرة داخل الـ access token. */
export interface JwtAccessPayload {
  sub: string; // userId
  siteId: string;
  role: UserRole;
  type: 'access';
}

/** Claims مُشفّرة داخل الـ refresh token. */
export interface JwtRefreshPayload {
  sub: string; // userId
  siteId: string;
  jti: string; // معرّف فريد للتوكن، يُستخدم للإبطال الانتقائي في Redis
  type: 'refresh';
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // ثواني، لعمر الـ access token
}
