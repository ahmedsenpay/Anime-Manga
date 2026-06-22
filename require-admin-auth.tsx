'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminAuth } from './auth-context';
import { ADMIN_PANEL_ROLES, DecodedAccessToken } from './decode-token';

/**
 * يتحقق من تسجيل الدخول **والدور** — الفرق الجوهري عن RequireAuth
 * بـ apps/web. التحقق هنا للعرض فقط (UX) — الحماية الحقيقية تبقى
 * دائمًا في @Roles() بالـ backend؛ تجاوز هذا الفحص بالواجهة لن
 * ينجح بأي طلب API فعلي محمي بدور غير كافٍ.
 */
export function RequireAdminAuth({
  children,
  allowedRoles = ADMIN_PANEL_ROLES,
}: {
  children: React.ReactNode;
  allowedRoles?: DecodedAccessToken['role'][];
}) {
  const router = useRouter();
  const { user, isLoading } = useAdminAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.push('/login');
      return;
    }
    if (!allowedRoles.includes(user.role)) {
      router.push('/unauthorized');
    }
  }, [isLoading, user, allowedRoles, router]);

  if (isLoading) {
    return <div style={{ padding: '64px', textAlign: 'center', color: 'var(--color-text-muted)' }}>Loading…</div>;
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}
