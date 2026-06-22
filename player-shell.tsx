'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { VideoPlayer } from './video-player';
import { ServerSelector } from './server-selector';
import { EpisodeWithServers } from '@/lib/types/episode';

interface PlayerShellProps {
  animeSlug: string;
  episode: EpisodeWithServers;
  /** undefined إذا كانت هذي آخر حلقة منشورة — auto-next يُعطَّل وقتها. */
  nextEpisodeNumber: number | undefined;
}

/**
 * يجمع محرك التشغيل مع اختيار السيرفر، auto-next episode، وتحكم
 * لوحة المفاتيح الأساسي (مذكور بالمتطلبات الأصلية: "Keyboard
 * controls"). نطاق الاختصارات هنا أساسي عمدًا (مسافة للتشغيل/
 * الإيقاف، أسهم لتقديم/إرجاع 10 ثوانٍ) — لوحة اختصارات كاملة
 * (تغيير الجودة، الترجمة بلوحة المفاتيح) تحسين مستقبلي.
 */
export function PlayerShell({ animeSlug, episode, nextEpisodeNumber }: PlayerShellProps) {
  const router = useRouter();
  const [activeServerId, setActiveServerId] = useState(episode.servers[0]?.id);
  const [autoNextEnabled, setAutoNextEnabled] = useState(true);

  const activeServer = episode.servers.find((s) => s.id === activeServerId);

  // إعادة ضبط السيرفر النشط عند تغيّر الحلقة نفسها — بدون هذا،
  // التنقل لحلقة تالية كان سيحاول استخدام id سيرفر من الحلقة
  // القديمة غير الموجود بالجديدة.
  useEffect(() => {
    setActiveServerId(episode.servers[0]?.id);
  }, [episode.id, episode.servers]);

  // تحكم لوحة المفاتيح الأساسي — يتجاهل الأحداث لو focus داخل حقل إدخال.
  useEffect(() => {
    function handleKeydown(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      const video = document.querySelector('video');
      if (!video) return;

      if (e.code === 'Space') {
        e.preventDefault();
        video.paused ? video.play() : video.pause();
      } else if (e.code === 'ArrowRight') {
        video.currentTime += 10;
      } else if (e.code === 'ArrowLeft') {
        video.currentTime -= 10;
      }
    }

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, []);

  function handleEnded() {
    if (autoNextEnabled && nextEpisodeNumber !== undefined) {
      router.push(`/anime/${animeSlug}/watch/${nextEpisodeNumber}`);
    }
  }

  if (!activeServer) {
    return (
      <div
        style={{
          padding: '40px',
          textAlign: 'center',
          color: 'var(--color-text-muted)',
          fontFamily: 'var(--font-mono)',
          fontSize: '13px',
        }}
      >
        No playable server available for this episode.
      </div>
    );
  }

  return (
    <div>
      <VideoPlayer
        server={activeServer}
        subtitles={episode.subtitles}
        progressKey={`${animeSlug}:${episode.number}`}
        onEnded={handleEnded}
      />

      <div style={{ padding: '0 16px' }}>
        <ServerSelector servers={episode.servers} activeServerId={activeServer.id} onSelect={setActiveServerId} />

        {nextEpisodeNumber !== undefined && (
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              color: 'var(--color-text-muted)',
              marginTop: '4px',
            }}
          >
            <input type="checkbox" checked={autoNextEnabled} onChange={(e) => setAutoNextEnabled(e.target.checked)} />
            Auto-play next episode
          </label>
        )}
      </div>
    </div>
  );
}
