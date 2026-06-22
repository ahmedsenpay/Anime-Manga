import { DecodedAccessToken } from '../types/auth';

/**
 * يفك تشفير الجزء الثاني (payload) من JWT بصيغة base64url، بدون
 * أي تحقق من التوقيع — هذا decode بحت، ليس تحققًا أمنيًا. التحقق
 * الفعلي من صلاحية/سلامة التوكن يحدث حصرًا بالـ backend
 * (JwtAuthGuard) عند كل طلب API. الاستخدام الوحيد هنا هو قراءة
 * role/userId/exp لعرضها بالواجهة فورًا دون استدعاء شبكة إضافي —
 * لا تُستخدم هذي الدالة أبدًا لاتخاذ أي قرار أمني (مثل إخفاء/إظهار
 * محتوى حساس)، فقط لتحسين تجربة العرض.
 */
export function decodeAccessToken(token: string): DecodedAccessToken | null {
  try {
    const payloadSegment = token.split('.')[1];
    if (!payloadSegment) return null;
    const json = atob(payloadSegment.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as DecodedAccessToken;
  } catch {
    return null;
  }
}

export function isTokenExpired(decoded: DecodedAccessToken): boolean {
  return decoded.exp * 1000 < Date.now();
}
