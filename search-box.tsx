'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * نمط "تحديث URL بدل state محلي للنتائج" — الإرسال يحدّث ?q= ثم
 * Next.js يعيد render صفحة /search (Server Component) من جديد.
 * هذا يجعل كل بحث رابطًا قابلًا للمشاركة، ويتفادى تعقيد إدارة
 * حالة بحث "حي" بهذي النسخة الأولى.
 */
export function SearchBox({ initialQuery = '' }: { initialQuery?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px' }}>
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search anime, manga, novels…"
        style={{
          flex: 1,
          padding: '10px 14px',
          background: 'var(--color-bg-raised)',
          border: '1px solid var(--color-border-strong)',
          borderRadius: 'var(--radius)',
          color: 'var(--color-text)',
          fontSize: '14px',
        }}
      />
      <button
        type="submit"
        style={{
          padding: '10px 20px',
          background: 'var(--color-accent)',
          color: 'var(--color-bg)',
          border: 'none',
          borderRadius: 'var(--radius)',
          fontSize: '14px',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Search
      </button>
    </form>
  );
}
