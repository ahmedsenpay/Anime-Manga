'use client';

import { VideoServer } from '@/lib/types/episode';

interface ServerSelectorProps {
  servers: VideoServer[];
  activeServerId: string;
  onSelect: (serverId: string) => void;
}

/**
 * شريط اختيار السيرفر — يدعم "multiple video mirrors/servers per
 * episode" المذكور بالمتطلبات الأصلية. لا quality-selector منفصل
 * عن السيرفر نفسه (كل Server بالـ schema يحمل quality/language
 * خاصين به، فتبديل السيرفر = تبديل الجودة/اللغة بنفس الوقت — هذا
 * يطابق بنية البيانات الفعلية، لا تبسيطًا اعتباطيًا).
 */
export function ServerSelector({ servers, activeServerId, onSelect }: ServerSelectorProps) {
  if (servers.length <= 1) return null;

  return (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', padding: '12px 0' }}>
      {servers.map((server) => {
        const isActive = server.id === activeServerId;
        return (
          <button
            key={server.id}
            onClick={() => onSelect(server.id)}
            style={{
              padding: '6px 14px',
              fontSize: '12px',
              fontFamily: 'var(--font-mono)',
              border: `1px solid ${isActive ? 'var(--color-accent)' : 'var(--color-border-strong)'}`,
              borderRadius: 'var(--radius)',
              background: isActive ? 'var(--color-accent)' : 'transparent',
              color: isActive ? 'var(--color-bg)' : 'var(--color-text-muted)',
              cursor: 'pointer',
            }}
          >
            {server.serverName}
            {server.quality ? ` · ${server.quality}` : ''}
            {server.language ? ` · ${server.language}` : ''}
          </button>
        );
      })}
    </div>
  );
}
