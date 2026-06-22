import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getNovelChapter } from '@/lib/novel-api';
import { ApiError } from '@/lib/api-client';

export async function generateMetadata({ params }: { params: Promise<{ slug: string; number: string }> }) {
  const { slug, number } = await params;
  return { title: `Chapter ${number} — ${slug}` };
}

/**
 * واجهة قراءة نظيفة (clean reading UI) — عمود نص واحد بعرض مريح
 * للقراءة (65ch)، تباين عالٍ، تباعد أسطر سخي. تخصيص الخط الفعلي
 * (حجم/نوع، يحتاج 'use client' + localStorage أو حالة مستخدم) لم
 * يُبنَ بعد — هذا نسخة أولى بإعدادات ثابتة معقولة، وليست الميزة
 * الكاملة المذكورة بالمواصفة الأصلية ("Font customization").
 */
export default async function NovelChapterReaderPage({
  params,
}: {
  params: Promise<{ slug: string; number: string }>;
}) {
  const { slug, number } = await params;
  const chapterNumber = Number(number);

  if (Number.isNaN(chapterNumber)) {
    notFound();
  }

  let chapter;
  try {
    chapter = await getNovelChapter(slug, chapterNumber);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  // النص يُقسَّم لفقرات منفصلة بدل dangerouslySetInnerHTML —
  // تفاديًا لأي حقن HTML غير مقصود من محتوى من المفترض أن يكون نصًا عاديًا.
  const paragraphs = chapter.content.split(/\n\s*\n/).filter((p) => p.trim().length > 0);

  return (
    <div style={{ background: 'var(--color-bg)', minHeight: '100vh' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 20px',
          background: 'var(--color-bg)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <Link
          href={`/novel/${slug}`}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--color-text-muted)' }}
        >
          ← back
        </Link>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--color-accent)' }}>
          Chapter {chapter.number}
        </span>
        <span style={{ width: '40px' }} />
      </header>

      <main style={{ maxWidth: '65ch', margin: '0 auto', padding: '48px 24px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '32px', margin: '0 0 32px', lineHeight: 1.1 }}>
          {chapter.title ?? `Chapter ${chapter.number}`}
        </h1>

        <div style={{ fontSize: '18px', lineHeight: 1.8, color: 'var(--color-text)' }}>
          {paragraphs.map((paragraph, i) => (
            <p key={i} style={{ margin: '0 0 1.4em' }}>
              {paragraph}
            </p>
          ))}
        </div>
      </main>

      <footer style={{ textAlign: 'center', padding: '32px' }}>
        <Link
          href={`/novel/${slug}`}
          style={{
            display: 'inline-block',
            padding: '10px 24px',
            border: '1px solid var(--color-border-strong)',
            borderRadius: 'var(--radius)',
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            color: 'var(--color-text)',
          }}
        >
          End of chapter — back to series
        </Link>
      </footer>
    </div>
  );
}
