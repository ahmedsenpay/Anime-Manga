/** مطابقة فعليًا لـ SearchService.search (راجع apps/api/src/modules/search). */
import { MediaAsset } from './anime';

interface SearchResultItem {
  id: string;
  slug: string;
  title: string;
  status: string;
  avgRating: number;
  coverImage: MediaAsset | null;
}

export interface UnifiedSearchResponse {
  query: string;
  results: {
    anime: SearchResultItem[];
    manga: SearchResultItem[];
    novel: SearchResultItem[];
  };
  totalResults: number;
}
