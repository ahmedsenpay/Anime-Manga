/**
 * مطابقة فعليًا لـ AnimeService.findEpisode بالـ backend — يرجع
 * الحلقة مع servers (مفلترة isActive فقط، مرتّبة بـ priority)
 * وsubtitles كاملة.
 */

export type VideoServerType = 'MP4_DIRECT' | 'HLS_M3U8' | 'DASH' | 'IFRAME_EMBED';

export interface VideoServer {
  id: string;
  serverName: string;
  type: VideoServerType;
  url: string;
  quality: string | null;
  language: string | null;
  priority: number;
}

export interface Subtitle {
  id: string;
  language: string;
  label: string;
  url: string;
  isDefault: boolean;
}

export interface EpisodeWithServers {
  id: string;
  number: number;
  title: string | null;
  synopsis: string | null;
  durationSeconds: number | null;
  servers: VideoServer[];
  subtitles: Subtitle[];
}
