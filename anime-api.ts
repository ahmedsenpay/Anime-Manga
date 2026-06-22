import { apiFetch } from './api-client';
import { AnimeDetail, AnimeListResponse } from './types/anime';
import { EpisodeWithServers } from './types/episode';

/** يطابق GET /anime?cursor=&take=&status=&sort= بـ AnimeController. */
export async function getAnimeList(params?: {
  cursor?: string;
  status?: string;
  sort?: string;
}): Promise<AnimeListResponse> {
  const query = new URLSearchParams();
  if (params?.cursor) query.set('cursor', params.cursor);
  if (params?.status) query.set('status', params.status);
  if (params?.sort) query.set('sort', params.sort);

  const qs = query.toString();
  return apiFetch<AnimeListResponse>(`/anime${qs ? `?${qs}` : ''}`);
}

/** يطابق GET /anime/:slug بـ AnimeController. */
export async function getAnimeBySlug(slug: string): Promise<AnimeDetail> {
  return apiFetch<AnimeDetail>(`/anime/${encodeURIComponent(slug)}`);
}

/** يطابق GET /anime/:slug/episodes/:number بـ AnimeController. */
export async function getEpisode(slug: string, episodeNumber: number): Promise<EpisodeWithServers> {
  return apiFetch<EpisodeWithServers>(`/anime/${encodeURIComponent(slug)}/episodes/${episodeNumber}`);
}
