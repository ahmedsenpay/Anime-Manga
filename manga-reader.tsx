import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { getMangaChapter } from '@/lib/manga-api';
import { ApiError } from '@/lib/api-client';

export async function generateMetadata({ params }: { params: Promise<{ slug: string; number: string }> }) {
  const { slug, number } = await params;
  return { title: `Chapter ${number} — ${slug}` };
}

/**
 * قارئ عمودي (vertical scroll) — النمط الأكثر شيوعًا بقراء المانجا
 * الحديثين، أبسط تطبيقًا من "page mode" (الذي يحتاج تنقل
 * صفحة-بصفحة وlogic تحميل مسبق أكثر تعقيدًا). page mode يبقى
 * تحسينًا مستقبليًا منطقيًا، غير مُطبَّق بهذي النسخة الأولى.
 *
 * Lazy loading: next/image يطبّق lazy loading افتراضيًا لكل صورة
 * لا تحمل priority — لا حاجة لمكتبة intersection-observer منفصلة.
 */
export default async function MangaChapterReaderPage({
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
    chapter = await getMangaChapter(slug, chapterNumber);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  return (
    <div style={{ background: '#0a0908', minHeight: '100vh' }}>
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
          href={`/manga/${slug}`}
          style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--color-text-muted)' }}
        >
          ← back
        </Link>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--color-accent)' }}>
          {chapter.title ?? `Chapter ${chapter.number}`}
        </span>
        <span style={{ width: '40px' }} />
      </header>

      <main style={{ maxWidth: '860px', margin: '0 auto', display: 'flex', flexDirection: 'column' }}>
        {chapter.pages.map((page) => (
          <div
            key={page.pageNumber}
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio:
                page.mediaAsset.width && page.mediaAsset.height
                  ? `${page.mediaAsset.width} / ${page.mediaAsset.height}`
                  : '2 / 3',
            }}
          >
            <Image
              src={page.mediaAsset.url}
              alt={`Page ${page.pageNumber}`}
              fill
              sizes="(max-width: 860px) 100vw, 860px"
              style={{ objectFit: 'contain' }}
              priority={page.pageNumber <= 2}
            />
          </div>
        ))}
      </main>

      <footer style={{ textAlign: 'center', padding: '32px' }}>
        <Link
          href={`/manga/${slug}`}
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
