import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * يُعلّم راوت أو controller بأنه لا يحتاج JWT صالح. يُستخدم مع
 * تسجيل الدخول/التسجيل/تجديد التوكن، حيث JwtAuthGuard مُفعّل
 * عالميًا بشكل افتراضي على كل المسارات الأخرى.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
