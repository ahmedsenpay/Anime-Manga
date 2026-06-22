import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { getAnimeBySlug } from '@/lib/anime-api';
import { ContentStamp } from '@/components/ui/content-stamp';
import { BookmarkButton } from '@/components/shared/bookmark-button';
import { ApiError } from '@/lib/api-client';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const anime = await getAnimeBySlug(slug);
    return { title: anime.title, description: anime.description.slice(0, 160) };
  } catch {
    return { title: 'Anime' };
  }
}

export default async function AnimeDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let anime;
  try {
    anime = await getAnimeBySlug(slug);
  } catch (err) {
    // 404 حقيقي من AnimeController.findOne (NotFoundException) →
    // صفحة 404 فعلية لـ Next.js، لا رسالة خطأ عامة. أي خطأ آخر
    // (مثلًا API غير متاح) يُعاد رميه بدل التظاهر بأن المحتوى غير موجود.
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  return (
    <main style={{ maxWidth: 'var(--container-max)', margin: '0 auto' }}>
      <div
        style={{
          position: 'relative',
          height: '320px',
          background: anime.bannerImage ? undefined : 'var(--color-bg-overlay)',
        }}
      >
        {anime.bannerImage && (
          <Image src={anime.bannerImage.url} alt="" fill style={{ objectFit: 'cover', opacity: 0.35 }} priority />
        )}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, transparent 0%, var(--color-bg) 95%)',
          }}
        />
      </div>

      <div style={{ display: 'flex', gap: '24px', padding: '0 24px', marginTop: '-140px', position: 'relative' }}>
        <div
          style={{
            flexShrink: 0,
            width: '200px',
            aspectRatio: '2 / 3',
            position: 'relative',
            border: '1px solid var(--color-border-strong)',
            background: 'var(--color-bg-overlay)',
          }}
        >
          {anime.coverImage && (
            <Image src={anime.coverImage.url} alt={anime.title} fill style={{ objectFit: 'cover' }} />
          )}
        </div>

        <div style={{ paddingTop: '140px', flex: 1, minWidth: 0 }}>
          <ContentStamp kind="anime" />
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(28px, 4vw, 44px)',
              margin: '12px 0 8px',
              lineHeight: 1.05,
            }}
          >
            {anime.title}
          </h1>

          {anime.alternativeTitles.length > 0 && (
            <p style={{ color: 'var(--color-text-muted)', fontSize: '14px', margin: '0 0 16px' }}>
              {anime.alternativeTitles.join(' · ')}
            </p>
          )}

          <div
            style={{
              display: 'flex',
              gap: '16px',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              color: 'var(--color-text-muted)',
              marginBottom: '20px',
            }}
          >
            <span>{anime.releaseYear ?? '—'}</span>
            <span>{anime.studio ?? 'Studio unknown'}</span>
            <span>
              {anime.avgRating > 0 ? `★ ${anime.avgRating.toFixed(1)} (${anime.ratingCount})` : 'No ratings yet'}
            </span>
          </div>

          {anime.genres.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
              {anime.genres.map(({ genre }) => (
                <span
                  key={genre.id}
                  style={{
                    fontSize: '12px',
                    padding: '4px 10px',
                    border: '1px solid var(--color-border-strong)',
                    borderRadius: 'var(--radius)',
                    color: 'var(--color-text-muted)',
                  }}
                >
                  {genre.name}
                </span>
              ))}
            </div>
          )}

          <div style={{ marginBottom: '20px' }}>
            <BookmarkButton contentType="ANIME" contentId={anime.id} />
          </div>

          <p style={{ lineHeight: 1.6, color: 'var(--color-text)', maxWidth: '70ch' }}>{anime.description}</p>
        </div>
      </div>

      <section style={{ padding: '40px 24px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', margin: '0 0 16px' }}>EPISODES</h2>

        {anime.episodes.length === 0 ? (
          <p style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
            No episodes published yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {anime.episodes.map((ep) => (
              <Link
                key={ep.id}
                href={`/anime/${anime.slug}/watch/${ep.number}`}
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
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '13px',
                    color: 'var(--color-accent)',
                    minWidth: '32px',
                  }}
                >
                  {String(ep.number).padStart(2, '0')}
                </span>
                <span style={{ fontSize: '14px', flex: 1 }}>{ep.title ?? `Episode ${ep.number}`}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
