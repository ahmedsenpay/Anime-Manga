import Image from 'next/image';
import Link from 'next/link';
import { ContentStamp } from '../ui/content-stamp';

interface ContentCardProps {
  href: string;
  title: string;
  coverUrl: string | null;
  subtitle: string | null;
  avgRating: number;
  stampKind: 'anime' | 'manga' | 'novel';
}

/**
 * بطاقة عرض موحّدة لأنواع المحتوى الثلاثة. على عكس قرار عدم توحيد
 * Manga/Novel بالـ backend (حيث الاختلاف الجوهري بالمحتوى الفعلي
 * يبرر الفصل)، هنا البطاقة بصريًا متطابقة 100% بين الأنواع الثلاثة
 * — الفرق الوحيد هو لون/نص الختم وحقل "السنة أو الحالة" المعروض،
 * فالتوحيد هنا مبرر فعليًا (DRY حقيقي، لا تجريد مصطنع).
 */
export function ContentCard({ href, title, coverUrl, subtitle, avgRating, stampKind }: ContentCardProps) {
  return (
    <Link
      href={href}
      style={{
        display: 'block',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius)',
        overflow: 'hidden',
        background: 'var(--color-bg-raised)',
      }}
    >
      <div style={{ position: 'relative', aspectRatio: '2 / 3', background: 'var(--color-bg-overlay)' }}>
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt={title}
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
          <ContentStamp kind={stampKind} />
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
          {title}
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
          <span>{subtitle ?? '—'}</span>
          <span style={{ color: avgRating > 0 ? 'var(--color-accent)' : 'var(--color-text-faint)' }}>
            {avgRating > 0 ? `★ ${avgRating.toFixed(1)}` : 'unrated'}
          </span>
        </div>
      </div>
    </Link>
  );
}
