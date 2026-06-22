'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { RequireAuth } from '@/components/dashboard/require-auth';
import { useAuth } from '@/lib/auth/auth-context';
import { apiFetch, ApiError } from '@/lib/api-client';
import { ListEntryItem, ListStatus, resolveContentRef } from '@/lib/types/dashboard';

const STATUS_TABS: { value: ListStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'WATCHING', label: 'Watching' },
  { value: 'READING', label: 'Reading' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'ON_HOLD', label: 'On Hold' },
  { value: 'DROPPED', label: 'Dropped' },
  { value: 'PLAN_TO_CONSUME', label: 'Plan to Watch/Read' },
];

export default function LibraryPage() {
  return (
    <RequireAuth>
      <LibraryContent />
    </RequireAuth>
  );
}

function LibraryContent() {
  const { accessToken } = useAuth();
  const [activeTab, setActiveTab] = useState<ListStatus | 'ALL'>('ALL');
  const [items, setItems] = useState<ListEntryItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;
    setItems(null);
    setError(null);

    const query = activeTab !== 'ALL' ? `?status=${activeTab}` : '';
    apiFetch<ListEntryItem[]>(`/me/list${query}`, { accessToken })
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Failed to load your library');
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken, activeTab]);

  return (
    <main style={{ maxWidth: 'var(--container-max)', margin: '0 auto', padding: '32px 24px' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '40px', margin: '0 0 24px' }}>MY LIBRARY</h1>

      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '24px' }}>
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            style={{
              padding: '6px 14px',
              fontSize: '13px',
              fontFamily: 'var(--font-mono)',
              border: `1px solid ${activeTab === tab.value ? 'var(--color-accent)' : 'var(--color-border-strong)'}`,
              borderRadius: 'var(--radius)',
              background: activeTab === tab.value ? 'var(--color-accent)' : 'transparent',
              color: activeTab === tab.value ? 'var(--color-bg)' : 'var(--color-text-muted)',
              cursor: 'pointer',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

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
          Nothing here yet. Add titles to your list from any anime, manga, or novel page.
        </p>
      )}

      {items && items.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {items.map((item) => {
            const resolved = resolveContentRef(item);
            if (!resolved) return null;

            return (
              <Link
                key={item.id}
                href={resolved.href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '10px 12px',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius)',
                  background: 'var(--color-bg-raised)',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    width: '44px',
                    height: '64px',
                    flexShrink: 0,
                    background: 'var(--color-bg-overlay)',
                  }}
                >
                  {resolved.ref.coverImage && (
                    <Image src={resolved.ref.coverImage.url} alt="" fill style={{ objectFit: 'cover' }} />
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: '14px', fontWeight: 600 }}>{resolved.ref.title}</p>
                  <p
                    style={{
                      margin: '4px 0 0',
                      fontSize: '11px',
                      fontFamily: 'var(--font-mono)',
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    {item.contentType} · {item.status}
                    {item.score ? ` · ${item.score}/10` : ''}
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
