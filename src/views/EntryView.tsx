import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppStore } from '@/store/app.store';
import { getEntry } from '@/db/queries/entries';
import { exportPDF } from '@/modules/pdf/export';
import { fmtDate, initials } from '@/lib/format';
import { t } from '@/i18n';
import { Shell } from '@/components/Shell';
import { SectionLabel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LabText } from '@/components/ui/LabText';
import type { Entry } from '@/types';

// ─── Section color tokens (matches StepCapture preview palette) ───────────────
const SECTION_COLOR = {
  objective:    { border: '#1D9E75', label: '#1D9E75', bg: 'rgba(29,158,117,.04)' },
  procedure:    { border: '#534AB7', label: '#534AB7', bg: 'rgba(83,74,183,.04)'  },
  observations: { border: '#BA7517', label: '#BA7517', bg: 'rgba(186,117,23,.04)' },
  conclusions:  { border: '#1D9E75', label: '#1D9E75', bg: 'rgba(29,158,117,.04)' },
  deviations:   { border: '#A32D2D', label: '#A32D2D', bg: 'rgba(163,45,45,.05)'  },
  references:   { border: '#3B6D11', label: '#3B6D11', bg: 'rgba(59,109,17,.04)'  },
} as const;

// ─── Section block ────────────────────────────────────────────────────────────

const Section = ({
  sectionKey,
  label,
  children,
}: {
  sectionKey: keyof typeof SECTION_COLOR;
  label: string;
  children: React.ReactNode;
}) => {
  const { border, label: labelColor, bg } = SECTION_COLOR[sectionKey];
  return (
    <div
      className="rounded-r-sm mb-4 pl-4 pr-3 py-3"
      style={{ borderLeft: `3px solid ${border}`, background: bg }}
    >
      <div
        className="text-[9px] font-bold uppercase tracking-[.1em] mb-2"
        style={{ color: labelColor }}
      >
        {label}
      </div>
      {children}
    </div>
  );
};

// ─── Materials / Equipment tables ─────────────────────────────────────────────

const TH = ({ children }: { children: React.ReactNode }) => (
  <th className="text-left px-1.5 py-1 text-[10px] font-bold text-tx3 border-b border-border uppercase tracking-[.04em]">
    {children}
  </th>
);
const TD = ({ children }: { children: React.ReactNode }) => (
  <td className="px-1.5 py-1.5 text-[13px]">{children || <span className="text-tx3">—</span>}</td>
);

// ─── View ─────────────────────────────────────────────────────────────────────

export const EntryView = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lang, toast } = useAppStore(s => ({ lang: s.lang, toast: s.toast }));
  const [entry, setEntry] = useState<Entry | null>(null);

  useEffect(() => {
    getEntry(parseInt(id ?? '0', 10)).then(e => { if (!e) navigate(-1); else setEntry(e); });
  }, [id, navigate]);

  if (!entry) return null;

  const mats = entry.materials?.filter(m => m.name);
  const eqs  = entry.equipment?.filter(q => q.name);

  const pdf = async () => {
    try { await exportPDF(entry, lang); toast(t('pdfexp'), 'ok'); }
    catch (e) { toast(`PDF error: ${e}`, 'err'); }
  };

  return (
    <Shell back={`/project/${entry.projectId}`}>

      {/* ── Entry header ─────────────────────────────────────────────────────── */}
      <div className="mb-5 no-print">
        {/* Top meta row */}
        <div className="flex items-start gap-2 mb-2">
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span className="font-mono text-[11px] font-semibold text-tx3 tracking-wider">
                {entry.entryNum}
              </span>
              {entry.norms.map(n => <Badge key={n} norm={n} />)}
              {entry.signed && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-success-light text-success">
                  ✓ {lang === 'es' ? 'Firmada' : 'Signed'}
                </span>
              )}
            </div>
            <h1 className="text-[20px] font-bold leading-snug text-tx1 mb-1">
              {entry.title || '—'}
            </h1>
            <div className="text-[12px] text-tx2 flex items-center gap-2 flex-wrap">
              <span>{entry.author}</span>
              <span className="text-tx3">·</span>
              <span>{fmtDate(entry.date, lang)}</span>
              {entry.projectName && (
                <>
                  <span className="text-tx3">·</span>
                  <span>{entry.projectName}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex gap-1.5 flex-shrink-0">
            <Button size="sm" onClick={pdf}>↓ PDF</Button>
            <Button size="sm" onClick={() => window.print()}>🖨</Button>
          </div>
        </div>
      </div>

      {/* ── Header card (metadata) ────────────────────────────────────────────── */}
      <div className="bg-surface border border-border rounded-card p-4 mb-3">
        <SectionLabel>{t('header')}</SectionLabel>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2">
          {[
            [t('eid'),   entry.entryNum],
            [t('edate'), fmtDate(entry.date, lang)],
            [t('eauth'), entry.author],
            [t('eprj'),  entry.projectName],
            ...(entry.norms.includes('GMP') ? [[t('batch'), entry.batch], [t('pcode'), entry.productCode]] : []),
            ...(entry.norms.includes('ISO') ? [[t('docn'),  entry.docNum],  [t('procref'), entry.processRef]] : []),
          ].map(([label, value]) => (
            <div key={label} className="border-b border-border pb-1.5">
              <div className="text-[10px] font-bold text-tx3 uppercase tracking-[.05em] mb-0.5">{label}</div>
              <div className="text-[13px] text-tx1">{value || <span className="text-tx3">—</span>}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Notebook sections ─────────────────────────────────────────────────── */}
      <div className="bg-surface border border-border rounded-card p-4 mb-3">

        {/* Objective */}
        {entry.objective && (
          <Section sectionKey="objective" label={t('eobj')}>
            <LabText text={entry.objective} />
          </Section>
        )}

        {/* Materials */}
        {mats?.length ? (
          <div className="mb-4">
            <SectionLabel>{t('mats')}</SectionLabel>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr>
                    {[t('mn'), t('mq'), t('ml'), t('mx'), t('ms')].map(h => (
                      <TH key={h}>{h}</TH>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {mats.map((m, i) => (
                    <tr key={i} className="border-b border-border hover:bg-primary/3 transition-colors">
                      <TD>{m.name}</TD>
                      <TD>{m.qty}</TD>
                      <TD>{m.lot && <span className="font-mono text-[12px] text-tx2">{m.lot}</span>}</TD>
                      <TD>{m.exp}</TD>
                      <TD>{m.supplier}</TD>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* Equipment */}
        {eqs?.length ? (
          <div className="mb-4">
            <SectionLabel>{t('equip')}</SectionLabel>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr>
                    {[t('en2'), t('em'), t('ec')].map(h => <TH key={h}>{h}</TH>)}
                  </tr>
                </thead>
                <tbody>
                  {eqs.map((q, i) => (
                    <tr key={i} className="border-b border-border hover:bg-primary/3 transition-colors">
                      <TD>{q.name}</TD>
                      <TD>{q.model}</TD>
                      <TD>{q.cal || t('nocal')}</TD>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* Environmental conditions */}
        {entry.env?.temp && (
          <div className="mb-4 p-3 bg-bg rounded-sm border border-border">
            <div className="text-[10px] font-bold text-tx3 uppercase tracking-[.08em] mb-1.5">{t('env')}</div>
            <div className="flex gap-4 text-[12px] text-tx2">
              <span><span className="text-tx3">{t('et2')}:</span> <strong className="text-tx1">{entry.env.temp}°C</strong></span>
              {entry.env.hum      && <span><span className="text-tx3">{t('eh')}:</span> <strong className="text-tx1">{entry.env.hum}%</strong></span>}
              {entry.env.pressure && <span><span className="text-tx3">{t('ep')}:</span> <strong className="text-tx1">{entry.env.pressure} kPa</strong></span>}
            </div>
          </div>
        )}

        {/* Procedure — uses timeline for visual step hierarchy */}
        {entry.procedure && (
          <Section sectionKey="procedure" label={t('proc')}>
            <LabText text={entry.procedure} variant="timeline" />
          </Section>
        )}

        {/* Observations */}
        {entry.observations && (
          <Section sectionKey="observations" label={t('obs')}>
            <LabText text={entry.observations} />
          </Section>
        )}

        {/* Attached image */}
        {entry.images?.length ? (
          <details className="border border-border rounded-sm overflow-hidden mb-4">
            <summary className="flex items-center gap-2 px-3 py-2.5 cursor-pointer text-xs font-semibold text-tx2 hover:bg-primary-light transition-colors">
              <span>📎</span>
              <span>{t('imgattached')} · {entry.images.length} {lang === 'es' ? 'archivo' : 'file'}{entry.images.length > 1 ? 's' : ''}</span>
              <span className="ml-auto text-[10px] text-tx3">▾ {t('show')}</span>
            </summary>
            <div className="px-3 pb-3">
              <img src={entry.images[0]} alt="evidence" className="max-w-full max-h-64 object-contain rounded-sm mt-2" />
            </div>
          </details>
        ) : null}

        {/* Deviations */}
        {entry.deviations && (
          <Section sectionKey="deviations" label={t('dev')}>
            <LabText text={entry.deviations} />
          </Section>
        )}

        {/* Conclusions */}
        {entry.conclusions && (
          <Section sectionKey="conclusions" label={t('conc')}>
            <LabText text={entry.conclusions} />
          </Section>
        )}

        {/* References */}
        {entry.references && (
          <Section sectionKey="references" label={t('refs')}>
            <LabText text={entry.references} />
          </Section>
        )}

        {/* Signature */}
        {entry.signed && (
          <>
            <SectionLabel>{t('signtit')}</SectionLabel>
            <div className="flex items-center gap-3 border border-border rounded-sm px-3 py-2.5 bg-success-light/40">
              <div className="w-10 h-10 rounded-full bg-primary-light text-primary flex items-center justify-center font-bold text-sm flex-shrink-0">
                {initials(entry.author)}
              </div>
              <div className="flex-1">
                <div className="font-semibold text-sm text-tx1">{entry.author}</div>
                <div className="text-xs text-tx2">{fmtDate(entry.signedAt, lang)}</div>
              </div>
              <div className="text-right">
                <div className="text-[9px] text-tx3 mb-0.5 uppercase tracking-wider">SHA-256</div>
                <div className="text-[9px] font-mono text-tx3 max-w-[90px] overflow-hidden break-all leading-tight">
                  {entry.hash?.slice(0, 24)}…
                </div>
              </div>
            </div>
          </>
        )}
      </div>

    </Shell>
  );
};
