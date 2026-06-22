/**
 * مطابقة فعليًا لـ apps/api/src/modules/manga/manga.service.ts —
 * راجع نفس ملاحظة anime.ts حول التحديث اليدوي المطلوب عند تغيّر
 * الـ backend.
 */
import { ContentStatus, Genre, MediaAsset } from './anime';

export interface MangaListItem {
  id: string;
  slug: string;
  title: string;
  status: ContentStatus;
  avgRating: number;
  coverImage: MediaAsset | null;
  genres: { genre: Genre }[];
}

export interface MangaListResponse {
  items: MangaListItem[];
  nextCursor: string | null;
}

export interface ChapterListItem {
  id: string;
  number: number;
  title: string | null;
  releaseDate: string | null;
}

export interface MangaDetail extends MangaListItem {
  alternativeTitles: string[];
  description: string;
  author: string | null;
  artist: string | null;
  releaseYear: number | null;
  favoriteCount: number;
  ratingCount: number;
  tags: { tag: Genre }[];
  chapters: ChapterListItem[];
}

export interface MangaPage {
  pageNumber: number;
  mediaAsset: { url: string; width: number | null; height: number | null };
}

export interface MangaChapterDetail {
  id: string;
  number: number;
  title: string | null;
  pages: MangaPage[];
}
