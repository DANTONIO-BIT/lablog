import type { Lang } from '@/types';

export const fmtDate = (iso: string | null | undefined, lang: Lang): string => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(lang === 'es' ? 'es-MX' : 'en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

export const initials = (name: string): string =>
  (name || '?').split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);

export const entryNum = (projectId: number, count: number): string => {
  const y = new Date().getFullYear();
  return `${String(projectId).padStart(2, '0')}-${y}-${String(count + 1).padStart(4, '0')}`;
};

export const nowISO = (): string => new Date().toISOString();
