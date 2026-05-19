import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app.store';
import { createProject } from '@/db/queries/projects';
import { NORMS, normColor } from '@/norms';
import { t } from '@/i18n';
import { Shell } from '@/components/Shell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import type { Norm } from '@/types';

const ALL_NORMS = Object.keys(NORMS) as Norm[];

export const NewProject = () => {
  const navigate = useNavigate();
  const { user, lang, toast, setActiveProject } = useAppStore(s => ({
    user: s.user, lang: s.lang, toast: s.toast, setActiveProject: s.setActiveProject,
  }));

  const [name, setName] = useState('');
  const [norms, setNorms] = useState<Norm[]>(user?.norms ?? ['GLP']);
  const [desc, setDesc] = useState('');

  const il = 'w-full px-3 py-2 border border-border rounded-sm text-sm bg-surface text-tx1 focus:outline-none focus:border-primary transition-colors';
  const lb = 'block text-[11px] font-semibold text-tx2 uppercase tracking-[.04em] mb-1';

  const toggleNorm = (n: Norm) =>
    setNorms(prev =>
      prev.includes(n)
        ? prev.length > 1 ? prev.filter(x => x !== n) : prev // at least one required
        : [...prev, n]
    );

  const submit = async () => {
    if (!name.trim()) { toast(t('prjreq'), 'err'); return; }
    const id = await createProject(name.trim(), norms, desc);
    setActiveProject(id);
    navigate(`/project/${id}`, { replace: true });
  };

  return (
    <Shell title={t('newprj')} back="/">
      <Card>
        <div className="mb-3">
          <label className={lb}>{t('pname')} *</label>
          <input className={il} value={name} onChange={e => setName(e.target.value)}
            placeholder={lang === 'es' ? 'Ej: Síntesis compuestos azólicos' : 'E.g.: Azole compound synthesis'} />
        </div>

        {/* Multi-norm selector */}
        <div className="mb-3">
          <label className={lb}>{lang === 'es' ? 'Normativas aplicables' : 'Applicable standards'}</label>
          <div className="space-y-1.5">
            {ALL_NORMS.map(n => {
              const v = NORMS[n];
              const active = norms.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => toggleNorm(n)}
                  className={cn(
                    'w-full flex items-start gap-3 px-3 py-2.5 rounded-sm border text-left transition-colors',
                    active ? 'border-primary bg-primary-light' : 'border-border bg-surface hover:bg-bg'
                  )}
                >
                  <div className={cn(
                    'w-4 h-4 rounded border flex-shrink-0 mt-0.5 flex items-center justify-center transition-colors',
                    active ? 'bg-primary border-primary' : 'border-border'
                  )}>
                    {active && <span className="text-white text-[10px] font-bold leading-none">✓</span>}
                  </div>
                  <div className="min-w-0">
                    <Badge norm={n} label={v.label} className={normColor[n]} />
                    <div className="text-[11px] text-tx3 mt-1 leading-relaxed">{v.desc[lang]}</div>
                  </div>
                </button>
              );
            })}
          </div>
          {norms.length > 1 && (
            <div className="mt-2 px-2 py-1.5 bg-success-light rounded-sm text-[11px] text-success">
              {lang === 'es'
                ? `Sistema integrado ${norms.join(' + ')} — el checklist unificado combinará los requisitos de todas las normativas seleccionadas.`
                : `Integrated ${norms.join(' + ')} system — the unified checklist will combine requirements from all selected standards.`}
            </div>
          )}
        </div>

        <div className="mb-4">
          <label className={lb}>{lang === 'es' ? 'Descripción (opcional)' : 'Description (optional)'}</label>
          <textarea className={il} rows={2} value={desc} onChange={e => setDesc(e.target.value)} />
        </div>
        <Button variant="primary" full onClick={submit}>{t('createprj')}</Button>
      </Card>

      {/* Norm guide */}
      <Card>
        <div className="text-[11px] font-bold text-primary uppercase tracking-[.08em] mb-3">{t('choosenorm')}</div>
        {Object.entries(NORMS).map(([k, v]) => (
          <div key={k} className="py-2.5 border-b border-border last:border-0">
            <Badge norm={k as Norm} label={v.label} className="mb-1.5" />
            <div className="text-xs text-tx2 mt-1">{v.full[lang]}</div>
            <div className="text-[11px] text-tx3 mt-1">{v.desc[lang]}</div>
          </div>
        ))}
        <div className="mt-3 pt-3 border-t border-border text-[11px] text-tx3 leading-relaxed">
          {lang === 'es'
            ? 'Puedes combinar normativas. El sistema unifica los checklists eliminando duplicados y etiqueta cada requisito con la norma que lo exige.'
            : 'You can combine standards. The system unifies checklists by removing duplicates and tags each requirement with the standard that requires it.'}
        </div>
      </Card>
    </Shell>
  );
};
