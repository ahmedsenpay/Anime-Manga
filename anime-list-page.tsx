'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/layout/admin-shell';
import { useAdminAuth } from '@/lib/auth-context';
import { listAnimeForAdmin, deleteAnime, AdminAnimeListItem } from '@/lib/anime-admin-api';
import { ApiError } from '@/lib/api-client';

export default function AdminAnimeListPage() {
  return (
    <AdminShell allowedRoles={['EDITOR', 'ADMIN', 'SUPER_ADMIN']}>
      <AnimeListContent />
    </AdminShell>
  );
}

function AnimeListContent() {
  const { accessToken, user } = useAdminAuth();
  const [items, setItems] = useState<AdminAnimeListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    if (!accessToken) return;
    try {
      const data = await listAnimeForAdmin(accessToken);
      setItems(data.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load anime list');
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  async function handleDelete(id: string, title: string) {
    if (!accessToken) return;
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;

    try {
      await deleteAnime(accessToken, id);
      await refresh();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to delete');
    }
  }

  const canDelete = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1 style={{ fontSize: '22px', margin: 0 }}>Anime</h1>
        <Link
          href="/content/anime/new"
          style={{
            padding: '8px 16px',
            background: 'var(--color-accent)',
            color: '#fff',
            borderRadius: 'var(--radius)',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          + New Anime
        </Link>
      </div>

      {error && <p style={{ color: 'var(--color-danger)', fontSize: '13px' }}>{error}</p>}

      {!items && !error && <p style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>Loading…</p>}

      {items && (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--color-border-strong)', textAlign: 'left' }}>
              <th style={thStyle}>Title</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Year</th>
              <th style={thStyle}>Views</th>
              <th style={thStyle}></th>
            </tr>
          </thead>
          <tbody>
            {items.map((anime) => (
              <tr key={anime.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                <td style={tdStyle}>{anime.title}</td>
                <td style={tdStyle}>
                  <span
                    style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--color-text-muted)' }}
                  >
                    {anime.status}
                  </span>
                </td>
                <td style={tdStyle}>{anime.releaseYear ?? '—'}</td>
                <td style={tdStyle}>{anime.viewCount}</td>
                <td style={{ ...tdStyle, textAlign: 'right' }}>
                  <Link
                    href={`/content/anime/${anime.id}`}
                    style={{ color: 'var(--color-accent)', marginRight: '12px' }}
                  >
                    Edit
                  </Link>
                  {canDelete && (
                    <button
                      onClick={() => handleDelete(anime.id, anime.title)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--color-danger)',
                        cursor: 'pointer',
                        padding: 0,
                        fontSize: '13px',
                      }}
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {items && items.length === 0 && (
        <p style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>No anime yet. Create the first one.</p>
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = { padding: '8px 8px', color: 'var(--color-text-muted)', fontWeight: 500 };
const tdStyle: React.CSSProperties = { padding: '10px 8px' };
