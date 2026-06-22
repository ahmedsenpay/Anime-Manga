'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/auth-context';

/**
 * يلف أي صفحة تتطلب تسجيل دخول. أثناء isLoading (تحقق أولي من
 * localStorage/محاولة تجديد التوكن عند تحميل الصفحة) يُعرض حالة
 * تحميل بدل تحويل فوري خاطئ — التحويل المبكر قبل انتهاء isLoading
 * كان سيُخرج أي مستخدم مسجَّل دخول فعليًا (حالة سباق: user لسا
 * null لحظة الفحص الأول رغم وجود توكن صالح بـ localStorage).
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [isLoading, user, router]);

  if (isLoading) {
    return <div style={{ padding: '64px', textAlign: 'center', color: 'var(--color-text-muted)' }}>Loading…</div>;
  }

  if (!user) {
    // يُعرض لحظيًا قبل أن يأخذ التحويل أثره — تفادي وميض محتوى
    // محمي قبل اكتمال router.push.
    return null;
  }

  return <>{children}</>;
}
