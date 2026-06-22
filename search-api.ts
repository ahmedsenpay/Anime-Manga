import { apiFetch } from './api-client';
import { UnifiedSearchResponse } from './types/search';

/** يطابق GET /search?q=&take= بـ SearchController. */
export async function searchContent(query: string, take = 10): Promise<UnifiedSearchResponse> {
  const params = new URLSearchParams({ q: query, take: String(take) });
  return apiFetch<UnifiedSearchResponse>(`/search?${params.toString()}`);
}
