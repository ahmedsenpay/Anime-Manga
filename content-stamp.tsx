type StampKind = 'anime' | 'manga' | 'novel';

const STAMP_LABEL: Record<StampKind, string> = {
  anime: 'アニメ',
  manga: 'マンガ',
  novel: '小説',
};

const STAMP_COLOR_VAR: Record<StampKind, string> = {
  anime: 'var(--stamp-anime)',
  manga: 'var(--stamp-manga)',
  novel: 'var(--stamp-novel)',
};

/**
 * العنصر المميز (signature element) لكامل التصميم — ختم مُستوحى
 * من أختام النشر اليابانية (hanko)، يميّز نوع المحتوى بصريًا فورًا
 * بدون نص توضيحي إضافي. يظهر بزاوية طفيفة على كل بطاقة محتوى.
 */
export function ContentStamp({ kind }: { kind: StampKind }) {
  const color = STAMP_COLOR_VAR[kind];

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3px 8px',
        fontFamily: 'var(--font-mono)',
        fontSize: '11px',
        fontWeight: 500,
        letterSpacing: '0.05em',
        color,
        border: `1.5px solid ${color}`,
        borderRadius: 'var(--radius)',
        transform: 'rotate(-3deg)',
        textTransform: 'uppercase',
        background: `color-mix(in srgb, ${color} 10%, transparent)`,
      }}
      aria-label={`Content type: ${kind}`}
    >
      {STAMP_LABEL[kind]}
    </span>
  );
}
