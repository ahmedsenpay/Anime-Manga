import Image from 'next/image';
import Link from 'next/link';
import { ContentStamp } from '../ui/content-stamp';
import { AnimeListItem } from '@/lib/types/anime';

export function AnimeCard({ anime }: { anime: AnimeListItem }) {
  return (
    <Link
      href={`/anime/${anime.slug}`}
      style={{
        display: 'block',
        position: 'relative',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius)',
        overflow: 'hidden',
        background: 'var(--color-bg-raised)',
      }}
    >
      <div style={{ position: 'relative', aspectRatio: '2 / 3', background: 'var(--color-bg-overlay)' }}>
        {anime.coverImage ? (
          <Image
            src={anime.coverImage.url}
            alt={anime.title}
            fill
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 200px"
            style={{ objectFit: 'cover' }}
          />
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: 'var(--color-text-faint)',
              fontFamily: 'var(--font-display)',
              fontSize: '14px',
            }}
          >
            NO COVER
          </div>
        )}
        <div style={{ position: 'absolute', top: 8, left: 8 }}>
          <ContentStamp kind="anime" />
        </div>
      </div>

      <div style={{ padding: '10px 12px' }}>
        <h3
          style={{
            margin: 0,
            fontSize: '14px',
            fontWeight: 600,
            lineHeight: 1.3,
            color: 'var(--color-text)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {anime.title}
        </h3>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginTop: '6px',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: 'var(--color-text-muted)',
          }}
        >
          <span>{anime.releaseYear ?? '—'}</span>
          <span style={{ color: anime.avgRating > 0 ? 'var(--color-accent)' : 'var(--color-text-faint)' }}>
            {anime.avgRating > 0 ? `★ ${anime.avgRating.toFixed(1)}` : 'unrated'}
          </span>
        </div>
      </div>
    </Link>
  );
}
