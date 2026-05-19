import { useAppStore } from '@/store/app.store';
import { t } from '@/i18n';
import { fmtDate } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { SectionLabel } from '@/components/ui/Card';
import type { Material, Equipment } from '@/types';

interface Props { onNext: () => void; onBack: () => void }

const il = 'w-full px-2.5 py-2 border border-border rounded-sm text-sm bg-surface text-tx1 focus:outline-none focus:border-primary transition-colors';
const ta = `${il} resize-y`;
const ro = `${il} bg-bg text-tx2`;
const lb = 'block text-[11px] font-semibold text-tx2 uppercase tracking-[.04em] mb-1';

export const StepForm = ({ onNext, onBack }: Props) => {
  const { draft, updateDraft, lang, toast, ocrImage } = useAppStore(s => ({
    draft: s.draft, updateDraft: s.updateDraft, lang: s.lang, toast: s.toast, ocrImage: s.ocrImage,
  }));

  if (!draft) return null;

  const upd = (k: keyof typeof draft, v: unknown) => updateDraft({ [k]: v } as Partial<typeof draft>);

  const addMat = () => upd('materials', [...draft.materials, { name: '', qty: '', lot: '', exp: '', supplier: '' }]);
  const updMat = (i: number, patch: Partial<Material>) =>
    upd('materials', draft.materials.map((m, idx) => idx === i ? { ...m, ...patch } : m));

  const addEq = () => upd('equipment', [...draft.equipment, { name: '', model: '', cal: '' }]);
  const updEq = (i: number, patch: Partial<Equipment>) =>
    upd('equipment', draft.equipment.map((e, idx) => idx === i ? { ...e, ...patch } : e));

  const advance = () => {
    if (!draft.title.trim()) { toast(t('titlereq'), 'err'); return; }
    onNext();
  };

  const mth = 'text-left px-1.5 py-1 text-[10px] font-bold text-tx3 border-b border-border uppercase tracking-[.04em]';
  const mtd = 'px-1 py-1';
  const mti = 'border-none bg-transparent px-1 py-1 w-full text-sm text-tx1 focus:outline-none focus:ring-1 focus:ring-primary rounded-sm';

  return (
    <div className="space-y-1">
      {/* Header */}
      <div className="bg-surface border border-border rounded-card p-4 mb-2.5">
        <SectionLabel>{t('header')}</SectionLabel>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <div><label className={lb}>{t('eid')}</label><input className={ro} readOnly value={draft.entryNum} /></div>
          <div><label className={lb}>{t('edate')}</label><input className={ro} readOnly value={fmtDate(draft.date, lang)} /></div>
          <div><label className={lb}>{t('eauth')}</label><input className={ro} readOnly value={draft.author} /></div>
          <div><label className={lb}>{t('eprj')}</label><input className={ro} readOnly value={draft.projectName} /></div>
        </div>
        <div className="mb-3">
          <label className={`${lb} after:content-['_*'] after:text-error`}>{t('etit')}</label>
          <input className={il} value={draft.title} onChange={e => upd('title', e.target.value)}
            placeholder={lang === 'es' ? 'Ej: Extracción ADN plasmídico de E. coli' : 'E.g.: Plasmid DNA extraction from E. coli'} />
        </div>
        <div>
          <label className={lb}>{t('eobj')}</label>
          <textarea className={ta} rows={3} value={draft.objective} onChange={e => upd('objective', e.target.value)}
            placeholder={lang === 'es' ? '¿Qué quieres lograr o demostrar?' : 'What do you aim to achieve?'} />
        </div>

        {/* GMP */}
        {draft.norms.includes('GMP') && <>
          <SectionLabel>{lang === 'es' ? 'Identificación GMP' : 'GMP Identification'}</SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={lb}>{t('batch')} *</label><input className={il} value={draft.batch} onChange={e => upd('batch', e.target.value)} /></div>
            <div><label className={lb}>{t('pcode')}</label><input className={il} value={draft.productCode} onChange={e => upd('productCode', e.target.value)} /></div>
            <div><label className={lb}>{t('op')}</label><input className={il} value={draft.operator} onChange={e => upd('operator', e.target.value)} /></div>
            <div><label className={lb}>{t('verif')}</label><input className={il} value={draft.verifier} onChange={e => upd('verifier', e.target.value)} /></div>
          </div>
          <div className="mt-2"><label className={lb}>{t('mfgs')}</label><input className={il} value={draft.mfgStep} onChange={e => upd('mfgStep', e.target.value)} /></div>
        </>}

        {/* ISO */}
        {draft.norms.includes('ISO') && <>
          <SectionLabel>{lang === 'es' ? 'Identificación ISO 9001' : 'ISO 9001 Identification'}</SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            <div><label className={lb}>{t('docn')}</label><input className={il} value={draft.docNum} onChange={e => upd('docNum', e.target.value)} /></div>
            <div><label className={lb}>{t('procref')}</label><input className={il} value={draft.processRef} onChange={e => upd('processRef', e.target.value)} /></div>
            <div><label className={lb}>{t('rev')}</label><input className={il} value={draft.revision} onChange={e => upd('revision', e.target.value)} /></div>
            <div><label className={lb}>{t('nc')}</label><input className={il} value={draft.ncRef} onChange={e => upd('ncRef', e.target.value)} /></div>
          </div>
        </>}
      </div>

      {/* Materials */}
      <div className="bg-surface border border-border rounded-card p-4 mb-2.5">
        <SectionLabel>{t('mats')}</SectionLabel>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr><th className={mth}>{t('mn')}</th><th className={mth}>{t('mq')}</th><th className={mth}>{t('ml')}</th><th className={mth}>{t('mx')}</th><th className={mth}>{t('ms')}</th></tr>
            </thead>
            <tbody>
              {draft.materials.map((m, i) => (
                <tr key={i} className="border-b border-border">
                  <td className={mtd}><input className={mti} value={m.name} onChange={e => updMat(i, { name: e.target.value })} /></td>
                  <td className={mtd}><input className={mti} value={m.qty}  onChange={e => updMat(i, { qty: e.target.value })} /></td>
                  <td className={mtd}><input className={mti} value={m.lot}  onChange={e => updMat(i, { lot: e.target.value })} /></td>
                  <td className={mtd}><input className={mti} value={m.exp}  onChange={e => updMat(i, { exp: e.target.value })} /></td>
                  <td className={mtd}><input className={mti} value={m.supplier} onChange={e => updMat(i, { supplier: e.target.value })} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button onClick={addMat} className="mt-2 text-xs text-primary font-semibold hover:underline">{t('addm')}</button>
      </div>

      {/* Equipment */}
      <div className="bg-surface border border-border rounded-card p-4 mb-2.5">
        <SectionLabel>{t('equip')}</SectionLabel>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr><th className={mth}>{t('en2')}</th><th className={mth}>{t('em')}</th><th className={mth}>{t('ec')}</th></tr>
            </thead>
            <tbody>
              {draft.equipment.map((q, i) => (
                <tr key={i} className="border-b border-border">
                  <td className={mtd}><input className={mti} value={q.name} onChange={e => updEq(i, { name: e.target.value })} /></td>
                  <td className={mtd}><input className={mti} value={q.model} onChange={e => updEq(i, { model: e.target.value })} /></td>
                  <td className={mtd}><input type="date" className={mti} value={q.cal} onChange={e => updEq(i, { cal: e.target.value })} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button onClick={addEq} className="mt-2 text-xs text-primary font-semibold hover:underline">{t('adde')}</button>
      </div>

      {/* Environmental */}
      <div className="bg-surface border border-border rounded-card p-4 mb-2.5">
        <SectionLabel>{t('env')}</SectionLabel>
        <div className="grid grid-cols-3 gap-2">
          <div><label className={lb}>{t('et2')}</label><input type="number" className={il} value={draft.env.temp} onChange={e => upd('env', { ...draft.env, temp: e.target.value })} placeholder="22" /></div>
          <div><label className={lb}>{t('eh')}</label><input type="number" className={il} value={draft.env.hum} onChange={e => upd('env', { ...draft.env, hum: e.target.value })} placeholder="55" /></div>
          <div><label className={lb}>{t('ep')}</label><input type="number" className={il} value={draft.env.pressure} onChange={e => upd('env', { ...draft.env, pressure: e.target.value })} placeholder="101.3" /></div>
        </div>
      </div>

      {/* Narrative fields */}
      <div className="bg-surface border border-border rounded-card p-4 mb-2.5 space-y-3">
        {[
          { lbl: t('proc'), key: 'procedure', ph: t('procph'), rows: 5 },
          { lbl: t('obs'),  key: 'observations', ph: t('obsph'), rows: 4 },
          { lbl: t('dev'),  key: 'deviations', ph: t('devph'), rows: 2 },
          { lbl: t('conc'), key: 'conclusions', ph: t('concph'), rows: 3 },
          { lbl: t('refs'), key: 'references', ph: t('refph'), rows: 2 },
        ].map(({ lbl, key, ph, rows }) => (
          <div key={key}>
            <SectionLabel>{lbl}</SectionLabel>
            <textarea
              className={ta} rows={rows} placeholder={ph}
              value={draft[key as keyof typeof draft] as string}
              onChange={e => upd(key as keyof typeof draft, e.target.value)}
            />
          </div>
        ))}

        {/* Image toggle */}
        {ocrImage && (
          <details className="border border-border rounded-sm overflow-hidden">
            <summary className="flex items-center gap-2 px-3 py-2.5 cursor-pointer text-xs font-semibold text-tx2 hover:bg-primary-light transition-colors">
              <span>📎</span>
              <span>{t('imgattached')}</span>
              <span className="ml-auto text-[10px] text-tx3">▾ {t('show')}</span>
            </summary>
            <div className="px-3 pb-3">
              <img src={ocrImage} alt="attached" className="max-w-full max-h-52 object-contain rounded-sm mt-2" />
            </div>
          </details>
        )}
      </div>

      <div className="flex gap-2 pt-1">
        <Button onClick={onBack}>{t('back')}</Button>
        <Button variant="primary" full onClick={advance}>{t('cont')} →</Button>
      </div>
    </div>
  );
};
