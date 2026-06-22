import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getAnimeBySlug, getEpisode } from '@/lib/anime-api';
import { PlayerShell } from '@/components/player/player-shell';
import { ApiError } from '@/lib/api-client';

export async function generateMetadata({ params }: { params: Promise<{ slug: string; episode: string }> }) {
  const { slug, episode } = await params;
  return { title: `Episode ${episode} — ${slug}` };
}

export default async function WatchPage({ params }: { params: Promise<{ slug: string; episode: string }> }) {
  const { slug, episode: episodeParam } = await params;
  const episodeNumber = Number(episodeParam);

  if (Number.isNaN(episodeNumber)) {
    notFound();
  }

  // يُجلَبان بالتوازي — تفاصيل الأنمي (لقائمة الحلقات الكاملة، لتحديد
  // رقم الحلقة التالية) والحلقة نفسها (للسيرفرات/الترجمات) مستقلان
  // تمامًا عن بعض، فلا داعي لانتظارهما بالتسلسل.
  let anime, episode;
  try {
    [anime, episode] = await Promise.all([getAnimeBySlug(slug), getEpisode(slug, episodeNumber)]);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  const sortedNumbers = anime.episodes.map((e) => e.number).sort((a, b) => a - b);
  const currentIndex = sortedNumbers.indexOf(episodeNumber);
  const nextEpisodeNumber = currentIndex >= 0 ? sortedNumbers[currentIndex + 1] : undefined;
  const prevEpisodeNumber = currentIndex > 0 ? sortedNumbers[currentIndex - 1] : undefined;

  return (
    <div style={{ background: '#0a0908', minHeight: '100vh' }}>
      <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ padding: '12px 16px' }}>
          <Link
            href={`/anime/${slug}`}
            style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--color-text-muted)' }}
          >
            ← {anime.title}
          </Link>
        </div>

        <PlayerShell animeSlug={slug} episode={episode} nextEpisodeNumber={nextEpisodeNumber} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px' }}>
          {prevEpisodeNumber !== undefined ? (
            <Link
              href={`/anime/${slug}/watch/${prevEpisodeNumber}`}
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
                padding: '8px 16px',
                border: '1px solid var(--color-border-strong)',
                borderRadius: 'var(--radius)',
              }}
            >
              ← Episode {prevEpisodeNumber}
            </Link>
          ) : (
            <span />
          )}

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', margin: 0 }}>
            EP {episode.number} {episode.title ? `— ${episode.title}` : ''}
          </h1>

          {nextEpisodeNumber !== undefined ? (
            <Link
              href={`/anime/${slug}/watch/${nextEpisodeNumber}`}
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
                padding: '8px 16px',
                border: '1px solid var(--color-border-strong)',
                borderRadius: 'var(--radius)',
                color: 'var(--color-accent)',
              }}
            >
              Episode {nextEpisodeNumber} →
            </Link>
          ) : (
            <span />
          )}
        </div>

        {episode.synopsis && (
          <p style={{ padding: '0 16px 32px', color: 'var(--color-text-muted)', lineHeight: 1.6, maxWidth: '70ch' }}>
            {episode.synopsis}
          </p>
        )}
      </div>
    </div>
  );
}
