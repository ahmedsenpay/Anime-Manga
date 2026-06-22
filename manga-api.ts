import { apiFetch } from './api-client';
import { MangaChapterDetail, MangaDetail, MangaListResponse } from './types/manga';

/** يطابق GET /manga?cursor=&status=&sort= بـ MangaController. */
export async function getMangaList(params?: {
  cursor?: string;
  status?: string;
  sort?: string;
}): Promise<MangaListResponse> {
  const query = new URLSearchParams();
  if (params?.cursor) query.set('cursor', params.cursor);
  if (params?.status) query.set('status', params.status);
  if (params?.sort) query.set('sort', params.sort);

  const qs = query.toString();
  return apiFetch<MangaListResponse>(`/manga${qs ? `?${qs}` : ''}`);
}

/** يطابق GET /manga/:slug. */
export async function getMangaBySlug(slug: string): Promise<MangaDetail> {
  return apiFetch<MangaDetail>(`/manga/${encodeURIComponent(slug)}`);
}

/** يطابق GET /manga/:slug/chapters/:number. */
export async function getMangaChapter(slug: string, number: number): Promise<MangaChapterDetail> {
  return apiFetch<MangaChapterDetail>(`/manga/${encodeURIComponent(slug)}/chapters/${number}`);
}
