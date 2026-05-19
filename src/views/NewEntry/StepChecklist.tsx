import { useAppStore } from '@/store/app.store';
import { getUnifiedChecklist, normColor } from '@/norms';
import { t } from '@/i18n';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import type { Norm } from '@/types';

interface Props { onNext: () => void; onBack: () => void; onForce: () => void }

export const StepChecklist = ({ onNext, onBack, onForce }: Props) => {
  const { draft, updateDraft, lang } = useAppStore(s => ({
    draft: s.draft, updateDraft: s.updateDraft, lang: s.lang,
  }));

  if (!draft) return null;

  const items = getUnifiedChecklist(draft.norms);
  const total = items.length;
  const done = items.filter(c => draft.checklist[c.id]).length;
  const allDone = done === total;
  const isMultiNorm = draft.norms.length > 1;

  const toggle = (id: string, v: boolean) =>
    updateDraft({ checklist: { ...draft.checklist, [id]: v } });

  return (
    <div className="space-y-3">
      {/* Status bar */}
      <div className={cn(
        'flex items-center gap-2 px-3 py-2.5 rounded-sm text-sm',
        allDone ? 'bg-success-light text-success' : 'bg-warning-light text-warning'
      )}>
        <span>{allDone ? '✓' : '⚠'}</span>
        <span>{allDone ? t('cok') : `${done}/${total} — ${t('cmiss')}`}</span>
        {isMultiNorm && (
          <span className="ml-auto text-[10px] font-bold uppercase tracking-[.06em] opacity-70">
            {draft.norms.join(' + ')}
          </span>
        )}
      </div>

      {/* Unified checklist */}
      <div className="bg-surface border border-border rounded-card p-4">
        <div className="text-[11px] font-bold text-primary uppercase tracking-[.08em] mb-3">
          {t('chktit')}
          {isMultiNorm
            ? ` · ${lang === 'es' ? 'Sistema integrado' : 'Integrated system'} ${draft.norms.join(' + ')}`
            : ` · ${draft.norms[0]}`}
        </div>
        {items.map(c => (
          <label key={c.id} className="flex items-start gap-2.5 py-2.5 border-b border-border last:border-0 cursor-pointer group">
            <input
              type="checkbox"
              className="mt-0.5 w-4 h-4 accent-primary flex-shrink-0 cursor-pointer"
              checked={!!draft.checklist[c.id]}
              onChange={e => toggle(c.id, e.target.checked)}
            />
            <div className="flex-1 min-w-0">
              <span className="text-[13px] leading-relaxed">{c[lang]}</span>
              {/* Show norm tags only if item appears in multiple norms or project has multiple norms */}
              {isMultiNorm && (
                <div className="flex gap-1 mt-1">
                  {c.norms.map((n: Norm) => (
                    <span
                      key={n}
                      className={cn('text-[9px] font-bold px-1 py-0.5 rounded tracking-[.04em]', normColor[n])}
                    >
                      {n === 'ISO' ? 'ISO 9001' : n}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </label>
        ))}
      </div>

      <div className="flex gap-2">
        <Button onClick={onBack}>{t('back')}</Button>
        {!allDone && (
          <Button size="sm" onClick={onForce} className="text-xs">{t('contalways')}</Button>
        )}
        <Button variant="primary" full disabled={!allDone} onClick={onNext}>
          {t('cont')} →
        </Button>
      </div>
    </div>
  );
};
