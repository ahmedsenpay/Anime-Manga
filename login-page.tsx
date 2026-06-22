'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth/auth-context';
import { ApiError } from '@/lib/api-client';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login(email, password);
      router.push('/');
    } catch (err) {
      // AuthService.login يرجّع نفس رسالة الخطأ بغض النظر إن كان
      // الإيميل غير موجود أو كلمة المرور خاطئة (تعمّد بالـ backend
      // لمنع تسريب معلومة "هل هذا الإيميل مسجَّل") — الرسالة
      // المعروضة هنا تعكس هذا مباشرة من جسم استجابة الـ backend.
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main style={{ maxWidth: '400px', margin: '64px auto', padding: '0 24px' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '32px', margin: '0 0 24px' }}>LOG IN</h1>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Email</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '13px', color: 'var(--color-text-muted)' }}>Password</span>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={inputStyle}
          />
        </label>

        {error && (
          <p style={{ color: 'var(--color-accent)', fontSize: '13px', fontFamily: 'var(--font-mono)', margin: 0 }}>
            {error}
          </p>
        )}

        <button type="submit" disabled={isSubmitting} style={submitButtonStyle}>
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p style={{ marginTop: '20px', fontSize: '13px', color: 'var(--color-text-muted)' }}>
        No account?{' '}
        <Link href="/register" style={{ color: 'var(--color-accent)' }}>
          Sign up
        </Link>
      </p>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  padding: '10px 12px',
  background: 'var(--color-bg-raised)',
  border: '1px solid var(--color-border-strong)',
  borderRadius: 'var(--radius)',
  color: 'var(--color-text)',
  fontSize: '14px',
};

const submitButtonStyle: React.CSSProperties = {
  padding: '12px',
  background: 'var(--color-accent)',
  color: 'var(--color-bg)',
  border: 'none',
  borderRadius: 'var(--radius)',
  fontSize: '14px',
  fontWeight: 600,
  cursor: 'pointer',
  marginTop: '8px',
};
