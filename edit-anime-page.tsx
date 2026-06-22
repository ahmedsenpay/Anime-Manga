'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AdminShell } from '@/components/layout/admin-shell';
import { AnimeForm } from '@/components/content/anime-form';
import { useAdminAuth } from '@/lib/auth-context';
import { apiFetch, ApiError } from '@/lib/api-client';
import { CreateAnimeInput } from '@/lib/anime-admin-api';

interface AdminAnimeListRawItem {
  id: string;
  slug: string;
  title: string;
  status: string;
  releaseYear: number | null;
  studio?: string;
}

/**
 * GET /anime/:id غير موجود فعليًا بـ AnimeController (المسار العام
 * يجلب بـ :slug فقط، لا :id). صفحة التعديل تحتاج بيانات العنصر
 * كاملة قبل ملء النموذج، فنستخدم endpoint القائمة المُفلتر يدويًا
 * — حل عملي بديل، وليس الأنسب أداءً (يجلب صفحة كاملة من القائمة
 * بدل عنصر واحد، ومحدود بأول 50 نتيجة). البديل الأصح هو إضافة
 * GET /anime/by-id/:id بالـ backend مستقبلًا؛ غير مُطبَّق بهذي
 * المرحلة — موثَّق كقيد صريح بدل حل يبدو كاملًا وهو ليس كذلك.
 */
export default function EditAnimePage() {
  const params = useParams<{ id: string }>();
  const { accessToken } = useAdminAuth();
  const [initialValues, setInitialValues] = useState<Partial<CreateAnimeInput> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;
    apiFetch<{ items: AdminAnimeListRawItem[] }>('/anime?take=50', { accessToken })
      .then((data) => {
        if (cancelled) return;
        const found = data.items.find((a) => a.id === params.id);
        if (!found) {
          setError('Anime not found in the first 50 results — pagination limitation, see code comment.');
          return;
        }
        setInitialValues({
          slug: found.slug,
          title: found.title,
          status: found.status,
          releaseYear: found.releaseYear ?? undefined,
          // الوصف غير موجود بـ select القائمة، يُجلب فارغًا ويُعاد
          // كتابته يدويًا — قيد إضافي لنفس سبب الملاحظة أعلاه.
          description: '',
        });
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Failed to load anime');
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken, params.id]);

  return (
    <AdminShell allowedRoles={['EDITOR', 'ADMIN', 'SUPER_ADMIN']}>
      <h1 style={{ fontSize: '22px', margin: '0 0 20px' }}>Edit Anime</h1>

      {error && <p style={{ color: 'var(--color-danger)', fontSize: '13px' }}>{error}</p>}

      {!initialValues && !error && <p style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>Loading…</p>}

      {initialValues && <AnimeForm mode="edit" animeId={params.id} initialValues={initialValues} />}
    </AdminShell>
  );
}
