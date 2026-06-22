/**
 * هذي الأنواع تعكس فعليًا شكل الاستجابة من AnimeService بالـ
 * backend (راجع apps/api/src/modules/anime/anime.service.ts) —
 * ليست أنواعًا مفترضة. عند تعديل الـ backend مستقبلًا، هذا الملف
 * يحتاج تحديثًا يدويًا مطابقًا (لا يوجد بعد توليد تلقائي للأنواع
 * عبر مشاركة فعلية لـ packages/shared-types بين apps/web وapps/api
 * — هذا تحسين مستقبلي منطقي حسب هيكل Phase 1 الأصلي).
 */

export type ContentStatus = 'ONGOING' | 'COMPLETED' | 'HIATUS' | 'CANCELLED' | 'UPCOMING';

export interface MediaAsset {
  url: string;
  width: number | null;
  height: number | null;
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

export interface AnimeListItem {
  id: string;
  slug: string;
  title: string;
  status: ContentStatus;
  releaseYear: number | null;
  avgRating: number;
  coverImage: MediaAsset | null;
  genres: { genre: Genre }[];
}

export interface AnimeListResponse {
  items: AnimeListItem[];
  nextCursor: string | null;
}

export interface EpisodeListItem {
  id: string;
  number: number;
  title: string | null;
  thumbnail: MediaAsset | null;
  durationSeconds: number | null;
  releaseDate: string | null;
}

export interface AnimeDetail extends AnimeListItem {
  alternativeTitles: string[];
  description: string;
  studio: string | null;
  bannerImage: MediaAsset | null;
  favoriteCount: number;
  ratingCount: number;
  tags: { tag: Genre }[];
  episodes: EpisodeListItem[];
}
