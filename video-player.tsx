'use client';

import { useEffect, useRef, useState } from 'react';
import { VideoServer, Subtitle } from '@/lib/types/episode';

const PROGRESS_STORAGE_PREFIX = 'watch-progress:';
const PROGRESS_SAVE_INTERVAL_MS = 5000;

interface VideoPlayerProps {
  server: VideoServer;
  subtitles: Subtitle[];
  /** مفتاح فريد للحلقة (animeSlug:episodeNumber) — يُستخدم لتخزين/استرجاع تقدم المشاهدة محليًا. */
  progressKey: string;
  onEnded?: () => void;
}

/**
 * محرك التشغيل الأساسي. يتعامل مع أنواع السيرفرات الأربعة
 * المعرَّفة بالـ schema:
 *   - MP4_DIRECT: <video> عادي، المتصفح يتعامل معه أصلًا
 *   - HLS_M3U8: عبر مكتبة hls.js (Safari يدعم m3u8 أصلًا، باقي
 *     المتصفحات تحتاج المكتبة — التحقق عبر canPlayType أولًا)
 *   - IFRAME_EMBED: <iframe> مباشر، لا تحكم بالتقدم/الاستئناف من
 *     جهتنا (السيرفر الخارجي يدير التشغيل بالكامل)
 *   - DASH: **غير مُطبَّق فعليًا بهذي النسخة** — يحتاج مكتبة
 *     dash.js منفصلة بنفس نمط hls.js أدناه؛ موضّح أدناه بدل التظاهر
 *     بدعم غير موجود.
 *
 * Resume playback: التقدم يُحفظ في localStorage فوريًا (يعمل دائمًا)،
 * ومحاولة مزامنته لـ WatchHistory عبر API تتطلب مستخدم مسجّل دخول
 * — راجع الملاحظة أسفل الملف، Auth UI غير موجود بعد فلا توجد طريقة
 * فعلية لاختبار هذا الجزء حاليًا.
 */
export function VideoPlayer({ server, subtitles, progressKey, onEnded }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hlsError, setHlsError] = useState<string | null>(null);
  const storageKey = `${PROGRESS_STORAGE_PREFIX}${progressKey}`;

  // تحميل HLS.js ديناميكيًا فقط عند الحاجة الفعلية — يتفادى تحميل
  // المكتبة (~30kb) لمستخدمي MP4/iframe الذين لا يحتاجونها إطلاقًا.
  useEffect(() => {
    if (server.type !== 'HLS_M3U8') return;
    const video = videoRef.current;
    if (!video) return;

    const canPlayNatively = video.canPlayType('application/vnd.apple.mpegurl') !== '';
    if (canPlayNatively) {
      video.src = server.url;
      return;
    }

    let hls: import('hls.js').default | undefined;
    let cancelled = false;

    import('hls.js')
      .then(({ default: Hls }) => {
        if (cancelled) return;
        if (!Hls.isSupported()) {
          setHlsError('HLS playback is not supported in this browser.');
          return;
        }
        hls = new Hls();
        hls.loadSource(server.url);
        hls.attachMedia(video);
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            setHlsError(`Playback error: ${data.details}`);
          }
        });
      })
      .catch(() => setHlsError('Failed to load HLS playback engine.'));

    return () => {
      cancelled = true;
      hls?.destroy();
    };
  }, [server]);

  // استئناف التشغيل من آخر موضع محفوظ محليًا
  useEffect(() => {
    if (server.type === 'IFRAME_EMBED' || server.type === 'DASH') return;
    const video = videoRef.current;
    if (!video) return;

    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(storageKey) : null;
    if (saved) {
      const seconds = Number(saved);
      if (!Number.isNaN(seconds) && seconds > 0) {
        video.currentTime = seconds;
      }
    }
  }, [server, storageKey]);

  // حفظ التقدم دوريًا (محليًا دائمًا؛ مزامنة API منفصلة، راجع الملاحظة)
  useEffect(() => {
    if (server.type === 'IFRAME_EMBED' || server.type === 'DASH') return;
    const video = videoRef.current;
    if (!video) return;

    const interval = setInterval(() => {
      if (typeof window !== 'undefined' && video.currentTime > 0) {
        window.localStorage.setItem(storageKey, String(Math.floor(video.currentTime)));
      }
    }, PROGRESS_SAVE_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [server, storageKey]);

  if (server.type === 'IFRAME_EMBED') {
    return (
      <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', background: '#000' }}>
        <iframe
          src={server.url}
          allowFullScreen
          style={{ width: '100%', height: '100%', border: 'none' }}
          title="Episode player"
        />
      </div>
    );
  }

  if (server.type === 'DASH') {
    return (
      <div
        style={{
          width: '100%',
          aspectRatio: '16 / 9',
          background: '#000',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--color-text-muted)',
          fontFamily: 'var(--font-mono)',
          fontSize: '13px',
        }}
      >
        DASH playback not yet implemented for this server.
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', background: '#000' }}>
      <video
        ref={videoRef}
        controls
        autoPlay
        onEnded={onEnded}
        src={server.type === 'MP4_DIRECT' ? server.url : undefined}
        style={{ width: '100%', height: '100%' }}
      >
        {subtitles.map((sub) => (
          <track
            key={sub.id}
            kind="subtitles"
            src={sub.url}
            srcLang={sub.language}
            label={sub.label}
            default={sub.isDefault}
          />
        ))}
      </video>
      {hlsError && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.85)',
            color: 'var(--color-text)',
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            padding: '16px',
            textAlign: 'center',
          }}
        >
          {hlsError}
        </div>
      )}
    </div>
  );
}

/**
 * ملاحظة صريحة حول حدود هذا التطبيق:
 * مزامنة التقدم مع WatchHistory عبر الـ API تتطلب توكن مستخدم
 * صالح (JwtAuthGuard العالمي بالـ backend). بما أن واجهة تسجيل
 * الدخول (Auth UI) لم تُبنَ بعد بـ apps/web، لا توجد طريقة فعلية
 * لتسجيل الدخول واختبار هذا المسار من المتصفح حاليًا — الحفظ
 * المحلي (localStorage) يعمل بمعزل تام عن هذا القيد ويبقى مفيدًا
 * حتى بدون حساب.
 */
