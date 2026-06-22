/** مطابقة فعليًا لما يرجعه AuthController (راجع apps/api/src/modules/auth). */

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * JwtAccessPayload الفعلي بالـ backend (sub, siteId, role, type) لا
 * يُرسَل كجسم استجابة منفصل — يُستخرج هنا من فك تشفير محلي بسيط
 * للـ JWT (decode فقط، بدون تحقق توقيع؛ التحقق الحقيقي يحدث
 * بالـ backend عند كل طلب لاحق). هذا يكفي لعرض role/userId بالواجهة
 * دون استدعاء API إضافي لكل تحميل صفحة.
 */
export interface DecodedAccessToken {
  sub: string;
  siteId: string;
  role: 'USER' | 'MODERATOR' | 'EDITOR' | 'ADMIN' | 'SUPER_ADMIN';
  type: 'access';
  exp: number;
}
