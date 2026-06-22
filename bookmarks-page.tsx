'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { RequireAuth } from '@/components/dashboard/require-auth';
import { useAuth } from '@/lib/auth/auth-context';
import { apiFetch, ApiError } from '@/lib/api-client';
import { BookmarkItem, resolveContentRef } from '@/lib/types/dashboard';

export default function BookmarksPage() {
  return (
    <RequireAuth>
      <BookmarksContent />
    </RequireAuth>
  );
}

function BookmarksContent() {
  const { accessToken } = useAuth();
  const [items, setItems] = useState<BookmarkItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;
    apiFetch<BookmarkItem[]>('/me/bookmarks', { accessToken })
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Failed to load bookmarks');
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  return (
    <main style={{ maxWidth: 'var(--container-max)', margin: '0 auto', padding: '32px 24px' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '40px', margin: '0 0 24px' }}>BOOKMARKS</h1>

      {error && (
        <p style={{ color: 'var(--color-accent)', fontFamily: 'var(--font-mono)', fontSize: '13px' }}>{error}</p>
      )}

      {!items && !error && (
        <p style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
          Loading…
        </p>
      )}

      {items && items.length === 0 && (
        <p style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
          No bookmarks yet. Use the bookmark button on any title page to save it here.
        </p>
      )}

      {items && items.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '16px' }}>
          {items.map((item) => {
            const resolved = resolveContentRef(item);
            if (!resolved) return null;

            return (
              <Link
                key={item.id}
                href={resolved.href}
                style={{
                  display: 'block',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius)',
                  overflow: 'hidden',
                  background: 'var(--color-bg-raised)',
                }}
              >
                <div style={{ position: 'relative', aspectRatio: '2 / 3', background: 'var(--color-bg-overlay)' }}>
                  {resolved.ref.coverImage && (
                    <Image
                      src={resolved.ref.coverImage.url}
                      alt={resolved.ref.title}
                      fill
                      style={{ objectFit: 'cover' }}
                    />
                  )}
                </div>
                <div style={{ padding: '8px 10px' }}>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '13px',
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {resolved.ref.title}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
