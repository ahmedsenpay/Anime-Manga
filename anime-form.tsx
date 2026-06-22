'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminAuth } from '@/lib/auth-context';
import { createAnime, updateAnime, CreateAnimeInput } from '@/lib/anime-admin-api';
import { ApiError } from '@/lib/api-client';

const STATUS_OPTIONS = ['ONGOING', 'COMPLETED', 'HIATUS', 'CANCELLED', 'UPCOMING'];

interface AnimeFormProps {
  mode: 'create' | 'edit';
  animeId?: string;
  initialValues?: Partial<CreateAnimeInput>;
}

export function AnimeForm({ mode, animeId, initialValues }: AnimeFormProps) {
  const router = useRouter();
  const { accessToken } = useAdminAuth();

  const [slug, setSlug] = useState(initialValues?.slug ?? '');
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [status, setStatus] = useState(initialValues?.status ?? 'ONGOING');
  const [releaseYear, setReleaseYear] = useState(initialValues?.releaseYear?.toString() ?? '');
  const [studio, setStudio] = useState(initialValues?.studio ?? '');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!accessToken) return;

    setError(null);
    setIsSubmitting(true);

    const payload: CreateAnimeInput = {
      slug,
      title,
      description,
      status,
      releaseYear: releaseYear ? Number(releaseYear) : undefined,
      studio: studio || undefined,
    };

    try {
      if (mode === 'create') {
        await createAnime(accessToken, payload);
      } else if (animeId) {
        await updateAnime(accessToken, animeId, payload);
      }
      router.push('/content/anime');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '520px' }}
    >
      <Field label="Slug">
        <input
          required
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          // slug غير قابل للتعديل بعد الإنشاء — UpdateAnimeDto بالـ
          // backend لا يقبل تغيير slug أصلًا (AnimeService.update لا
          // يمرر slug ضمن data المُحدَّثة).
          disabled={mode === 'edit'}
          style={inputStyle}
        />
        {mode === 'edit' && (
          <span style={{ fontSize: '11px', color: 'var(--color-text-faint)' }}>
            Slug cannot be changed after creation.
          </span>
        )}
      </Field>

      <Field label="Title">
        <input required value={title} onChange={(e) => setTitle(e.target.value)} style={inputStyle} />
      </Field>

      <Field label="Description">
        <textarea
          required
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={{ ...inputStyle, resize: 'vertical' }}
        />
      </Field>

      <Field label="Status">
        <select value={status} onChange={(e) => setStatus(e.target.value)} style={inputStyle}>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Release year">
        <input type="number" value={releaseYear} onChange={(e) => setReleaseYear(e.target.value)} style={inputStyle} />
      </Field>

      <Field label="Studio">
        <input value={studio} onChange={(e) => setStudio(e.target.value)} style={inputStyle} />
      </Field>

      {error && <p style={{ color: 'var(--color-danger)', fontSize: '13px', margin: 0 }}>{error}</p>}

      <button type="submit" disabled={isSubmitting} style={submitButtonStyle}>
        {isSubmitting ? 'Saving…' : mode === 'create' ? 'Create anime' : 'Save changes'}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <span style={{ fontSize: '12px', color: 'var(--color-text-muted)' }}>{label}</span>
      {children}
    </label>
  );
}

const inputStyle: React.CSSProperties = {
  padding: '9px 12px',
  background: 'var(--color-bg-input)',
  border: '1px solid var(--color-border-strong)',
  borderRadius: 'var(--radius)',
  color: 'var(--color-text)',
};

const submitButtonStyle: React.CSSProperties = {
  padding: '10px',
  background: 'var(--color-accent)',
  color: '#fff',
  border: 'none',
  borderRadius: 'var(--radius)',
  fontWeight: 600,
  cursor: 'pointer',
  marginTop: '4px',
};
