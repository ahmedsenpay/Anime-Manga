import { searchContent } from '@/lib/search-api';
import { SearchBox } from '@/components/shared/search-box';
import { ContentCard } from '@/components/shared/content-card';

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return { title: q ? `Search: ${q}` : 'Search' };
}

interface SearchResultItem {
  id: string;
  slug: string;
  title: string;
  status: string;
  avgRating: number;
  coverImage: { url: string } | null;
}

/**
 * Server Component — searchParams بصيغة Promise (نمط Next.js 15+،
 * راجع نفس قرار params بصفحات [slug] السابقة). لا حالة تحميل من
 * جهة العميل هنا؛ السلوك الافتراضي لـ Next.js كافٍ لنسخة أولى
 * (لم يُضَف loading.tsx مخصص).
 */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const query = q?.trim() ?? '';

  let results = null;
  let loadError: string | null = null;

  if (query) {
    try {
      results = await searchContent(query);
    } catch (err) {
      loadError = err instanceof Error ? err.message : 'Search failed';
    }
  }

  return (
    <main style={{ maxWidth: 'var(--container-max)', margin: '0 auto', padding: '32px 24px' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '40px', margin: '0 0 24px' }}>SEARCH</h1>

      <div style={{ marginBottom: '32px', maxWidth: '600px' }}>
        <SearchBox initialQuery={query} />
      </div>

      {!query && (
        <p style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
          Enter a title to search across anime, manga, and novels.
        </p>
      )}

      {loadError && (
        <p style={{ color: 'var(--color-accent)', fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
          Search failed: {loadError}
        </p>
      )}

      {results && results.totalResults === 0 && (
        <p style={{ color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
          No results for &quot;{query}&quot;.
        </p>
      )}

      {results && results.results.anime.length > 0 && (
        <ResultSection title="ANIME" items={results.results.anime} basePath="anime" stampKind="anime" />
      )}

      {results && results.results.manga.length > 0 && (
        <ResultSection title="MANGA" items={results.results.manga} basePath="manga" stampKind="manga" />
      )}

      {results && results.results.novel.length > 0 && (
        <ResultSection title="NOVELS" items={results.results.novel} basePath="novel" stampKind="novel" />
      )}
    </main>
  );
}

function ResultSection({
  title,
  items,
  basePath,
  stampKind,
}: {
  title: string;
  items: SearchResultItem[];
  basePath: string;
  stampKind: 'anime' | 'manga' | 'novel';
}) {
  return (
    <section style={{ marginBottom: '40px' }}>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', margin: '0 0 16px' }}>{title}</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '16px' }}>
        {items.map((item) => (
          <ContentCard
            key={item.id}
            href={`/${basePath}/${item.slug}`}
            title={item.title}
            coverUrl={item.coverImage?.url ?? null}
            subtitle={item.status}
            avgRating={item.avgRating}
            stampKind={stampKind}
          />
        ))}
      </div>
    </section>
  );
}
