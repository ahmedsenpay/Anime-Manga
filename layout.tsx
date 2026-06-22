import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { AuthProvider } from '@/lib/auth/auth-context';
import { NavAuthSection } from '@/components/auth/nav-auth-section';

export const metadata: Metadata = {
  title: 'Platform',
  description: 'Anime, Manga & Web Novel platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <nav
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '24px',
              padding: '16px 24px',
              borderBottom: '1px solid var(--color-border)',
            }}
          >
            <Link href="/" style={{ fontFamily: 'var(--font-display)', fontSize: '20px', letterSpacing: '0.03em' }}>
              PLATFORM
            </Link>
            <Link href="/anime" style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
              Anime
            </Link>
            <Link href="/manga" style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
              Manga
            </Link>
            <Link href="/novel" style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
              Novels
            </Link>
            <Link href="/search" style={{ fontSize: '14px', color: 'var(--color-text-muted)' }}>
              Search
            </Link>
            <NavAuthSection />
          </nav>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
