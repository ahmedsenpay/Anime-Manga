'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/auth-context';
import { apiFetch, ApiError } from '@/lib/api-client';

interface BookmarkButtonProps {
  contentType: 'ANIME' | 'MANGA' | 'NOVEL';
  contentId: string;
  initialBookmarked?: boolean;
}

/**
 * أول استخدام فعلي بالواجهة لمسار محمي بـ JWT (POST
 * /me/bookmarks/toggle بـ CommunityController) — يثبت أن سلسلة
 * "تسجيل دخول → تخزين توكن → إرفاقه بطلب → قبوله بالـ backend"
 * تعمل منطقيًا من البداية للنهاية، لا فقط القراءة العامة كما في كل
 * الصفحات السابقة.
 *
 * لا حالة ابتدائية حقيقية للمفضلة تُجلب هنا (initialBookmarked
 * افتراضي false دائمًا ما لم يُمرَّر صراحة) — جلب حالة المفضلة لكل
 * عنصر بصفحة القائمة يتطلب استعلامًا إضافيًا لكل بطاقة أو endpoint
 * مجمّع غير موجود حاليًا، تحسين مستقبلي.
 */
export function BookmarkButton({ contentType, contentId, initialBookmarked = false }: BookmarkButtonProps) {
  const router = useRouter();
  const { user, accessToken } = useAuth();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [isPending, setIsPending] = useState(false);

  async function handleClick() {
    if (!user || !accessToken) {
      router.push('/login');
      return;
    }

    setIsPending(true);
    try {
      const result = await apiFetch<{ bookmarked: boolean }>('/me/bookmarks/toggle', {
        method: 'POST',
        accessToken,
        body: JSON.stringify({ contentType, contentId }),
      });
      setBookmarked(result.bookmarked);
    } catch (err) {
      // فشل صامت بخطأ console بدل toast UI (نظام إشعارات toast لم
      // يُبنَ بعد بالواجهة) — لا يزال أفضل من تجاهل الخطأ كليًا.
      console.error('Failed to toggle bookmark:', err instanceof ApiError ? err.message : err);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={isPending}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 16px',
        fontSize: '13px',
        fontFamily: 'var(--font-mono)',
        border: `1px solid ${bookmarked ? 'var(--color-accent)' : 'var(--color-border-strong)'}`,
        borderRadius: 'var(--radius)',
        background: bookmarked ? 'var(--color-accent)' : 'transparent',
        color: bookmarked ? 'var(--color-bg)' : 'var(--color-text)',
        cursor: 'pointer',
        opacity: isPending ? 0.6 : 1,
      }}
    >
      {bookmarked ? '★ Bookmarked' : '☆ Bookmark'}
    </button>
  );
}
