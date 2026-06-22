/**
 * مطابقة فعليًا لـ ListEntryService.findAllForUser و
 * BookmarkService.findAllForUser بالـ backend. كلاهما يرجعان
 * anime/manga/novel كحقول nullable — فقط واحد منها مُعبّأ فعليًا
 * حسب contentType، نفس نمط discriminator المُستخدم بالـ Prisma
 * schema نفسها.
 */

export type ListStatus = 'WATCHING' | 'READING' | 'PLAN_TO_CONSUME' | 'COMPLETED' | 'ON_HOLD' | 'DROPPED';
export type ContentTypeValue = 'ANIME' | 'MANGA' | 'NOVEL';

interface MinimalContentRef {
  id: string;
  slug: string;
  title: string;
  coverImage: { url: string } | null;
  status?: string;
}

export interface ListEntryItem {
  id: string;
  contentType: ContentTypeValue;
  status: ListStatus;
  score: number | null;
  updatedAt: string;
  anime: MinimalContentRef | null;
  manga: MinimalContentRef | null;
  novel: MinimalContentRef | null;
}

export interface BookmarkItem {
  id: string;
  contentType: ContentTypeValue;
  createdAt: string;
  anime: MinimalContentRef | null;
  manga: MinimalContentRef | null;
  novel: MinimalContentRef | null;
}

interface ResolvableItem {
  contentType: ContentTypeValue;
  anime: MinimalContentRef | null;
  manga: MinimalContentRef | null;
  novel: MinimalContentRef | null;
}

/** يستخرج المرجع الفعلي المُعبّأ (واحد فقط من الثلاثة) ورابطه الصحيح. */
export function resolveContentRef(item: ResolvableItem): { ref: MinimalContentRef; href: string } | null {
  const ref = item.anime ?? item.manga ?? item.novel;
  if (!ref) return null;

  const basePath = item.contentType === 'ANIME' ? 'anime' : item.contentType === 'MANGA' ? 'manga' : 'novel';
  return { ref, href: `/${basePath}/${ref.slug}` };
}
