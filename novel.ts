/**
 * مطابقة فعليًا لـ apps/api/src/modules/novel/novel.service.ts.
 */
import { ContentStatus, Genre, MediaAsset } from './anime';

export interface NovelListItem {
  id: string;
  slug: string;
  title: string;
  status: ContentStatus;
  avgRating: number;
  coverImage: MediaAsset | null;
  genres: { genre: Genre }[];
}

export interface NovelListResponse {
  items: NovelListItem[];
  nextCursor: string | null;
}

export interface NovelChapterListItem {
  id: string;
  number: number;
  title: string | null;
  wordCount: number | null;
  releaseDate: string | null;
}

export interface NovelDetail extends NovelListItem {
  alternativeTitles: string[];
  description: string;
  author: string | null;
  releaseYear: number | null;
  favoriteCount: number;
  ratingCount: number;
  tags: { tag: Genre }[];
  chapters: NovelChapterListItem[];
}

export interface NovelChapterDetail {
  id: string;
  number: number;
  title: string | null;
  content: string;
  wordCount: number | null;
}
