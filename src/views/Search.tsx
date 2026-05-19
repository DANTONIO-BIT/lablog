import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app.store';
import { searchEntries } from '@/db/queries/entries';
import { fmtDate } from '@/lib/format';
import { t } from '@/i18n';
import { Shell } from '@/components/Shell';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Spinner';
import type { Entry } from '@/types';

export const Search = () => {
  const navigate = useNavigate();
  const { lang } = useAppStore(s => ({ lang: s.lang }));
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      if (!query.trim()) { setResults([]); setSearched(false); return; }
      setLoading(true);
      try {
        const r = await searchEntries(query.trim());
        setResults(r);
        setSearched(true);
      } finally {
        setLoading(false);
      }
    }, query.trim() ? 300 : 0);
  }, [query]);

  return (
    <Shell>
      <div className="mb-4">
        <div className="text-[19px] font-bold mb-3">{t('search')}</div>
        <div className="relative">
          <input
            type="search"
            className="w-full px-3 py-2.5 pr-9 border border-border rounded-card text-sm bg-surface text-tx1 focus:outline-none focus:border-primary transition-colors"
            placeholder={t('searchph')}
            value={query}
            onChange={e => setQuery(e.target.value)}
            autoFocus
          />
          {loading && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <Spinner className="h-4 w-4" />
            </div>
          )}
        </div>
      </div>

      {results.length > 0 && (
        <div className="space-y-2">
          {results.map(e => (
            <div
              key={e.id}
              onClick={() => navigate(`/entry/${e.id}`)}
              className="bg-surface border border-border rounded-card p-3 cursor-pointer hover:border-primary/40 transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-xs text-tx3 flex-shrink-0">{e.entryNum}</span>
                <div className="flex gap-1">{e.norms.map(n => <Badge key={n} norm={n} />)}</div>
                {e.signed && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-success-light text-success ml-auto">✓</span>
                )}
              </div>
              <div className="font-medium text-sm leading-snug mb-1">{e.title || '—'}</div>
              <div className="text-xs text-tx3">{e.projectName} · {fmtDate(e.date, lang)}</div>
              {e.observations && (
                <div className="text-[12px] text-tx2 mt-1.5 line-clamp-2 leading-relaxed">
                  {e.observations.slice(0, 160)}{e.observations.length > 160 ? '…' : ''}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {searched && results.length === 0 && !loading && (
        <div className="text-center py-12 text-tx3">
          <div className="text-4xl mb-3">🔍</div>
          <div className="text-sm">{t('nores')}</div>
        </div>
      )}

      {!query && !searched && (
        <div className="text-center py-16 text-tx3">
          <div className="text-4xl mb-3">🧫</div>
          <div className="text-sm">{lang === 'es' ? 'Escribe para buscar en tus entradas' : 'Type to search your entries'}</div>
        </div>
      )}
    </Shell>
  );
};
