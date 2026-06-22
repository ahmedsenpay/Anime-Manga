import Link from 'next/link';

/**
 * لا تزال placeholder — الهدف هو ربط أول مسار محتوى فعلي (/anime)
 * بدل نص ثابت، لإثبات أن التنقل الفعلي يعمل. تصميم الصفحة الرئيسية
 * النهائي (hero، صفوف ترند، إلخ) لم يُبنَ بعد.
 */
export default function HomePage() {
  return (
    <main style={{ padding: '64px 24px', maxWidth: '720px' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '40px', margin: '0 0 16px' }}>PLATFORM</h1>
      <p style={{ color: 'var(--color-text-muted)', lineHeight: 1.6, marginBottom: '24px' }}>
        Backend API is fully wired. Frontend pages are being built incrementally — start with{' '}
        <Link href="/anime" style={{ color: 'var(--color-accent)' }}>
          the anime catalog
        </Link>
        .
      </p>
    </main>
  );
}
