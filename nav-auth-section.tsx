'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth/auth-context';

/**
 * منفصل عن RootLayout (الذي يبقى Server Component) لأن هذا الجزء
 * فقط يحتاج useAuth (client-side state) — تحويل الـ layout كاملًا
 * لـ 'use client' كان سيفقد فوائد Server Components للصفحة كاملة
 * بلا داعٍ.
 */
export function NavAuthSection() {
  const { user, isLoading, logout } = useAuth();

  if (isLoading) {
    return <span style={{ fontSize: '13px', color: 'var(--color-text-faint)' }}>···</span>;
  }

  if (!user) {
    return (
      <div style={{ display: 'flex', gap: '12px', marginLeft: 'auto' }}>
        <Link href="/login" style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
          Log in
        </Link>
        <Link
          href="/register"
          style={{
            fontSize: '14px',
            padding: '6px 14px',
            background: 'var(--color-accent)',
            color: 'var(--color-bg)',
            borderRadius: 'var(--radius)',
          }}
        >
          Sign up
        </Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginLeft: 'auto' }}>
      <Link href="/me/library" style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
        My Library
      </Link>
      <Link href="/me/bookmarks" style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
        Bookmarks
      </Link>
      <span style={{ fontSize: '13px', fontFamily: 'var(--font-mono)', color: 'var(--color-text-muted)' }}>
        {user.role}
      </span>
      <button
        onClick={() => logout()}
        style={{
          fontSize: '14px',
          background: 'none',
          border: '1px solid var(--color-border-strong)',
          borderRadius: 'var(--radius)',
          padding: '6px 14px',
          color: 'var(--color-text)',
          cursor: 'pointer',
        }}
      >
        Log out
      </button>
    </div>
  );
}
