import { apiFetch } from './api-client';
import { NovelChapterDetail, NovelDetail, NovelListResponse } from './types/novel';

/** يطابق GET /novel?cursor=&status=&sort= بـ NovelController. */
export async function getNovelList(params?: {
  cursor?: string;
  status?: string;
  sort?: string;
}): Promise<NovelListResponse> {
  const query = new URLSearchParams();
  if (params?.cursor) query.set('cursor', params.cursor);
  if (params?.status) query.set('status', params.status);
  if (params?.sort) query.set('sort', params.sort);

  const qs = query.toString();
  return apiFetch<NovelListResponse>(`/novel${qs ? `?${qs}` : ''}`);
}

/** يطابق GET /novel/:slug. */
export async function getNovelBySlug(slug: string): Promise<NovelDetail> {
  return apiFetch<NovelDetail>(`/novel/${encodeURIComponent(slug)}`);
}

/** يطابق GET /novel/:slug/chapters/:number. */
export async function getNovelChapter(slug: string, number: number): Promise<NovelChapterDetail> {
  return apiFetch<NovelChapterDetail>(`/novel/${encodeURIComponent(slug)}/chapters/${number}`);
}
