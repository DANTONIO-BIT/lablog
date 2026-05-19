import type { Entry } from '@/types';
import { NORMS } from '@/norms';
import type { Lang } from '@/types';
import { fmtDate } from '@/lib/format';

export const exportPDF = async (entry: Entry, lang: Lang): Promise<void> => {
  const { jsPDF } = await import('jspdf');
  const nm = NORMS[entry.norms[0]];
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const lm = 18, maxW = 174;
  let y = 22;

  const nl = (txt: string, sz = 10, bold = false, color = '#1A1A18') => {
    doc.setFontSize(sz);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setTextColor(color);
    const ls = doc.splitTextToSize(String(txt || '—'), maxW);
    ls.forEach((l: string) => {
      if (y > 275) { doc.addPage(); y = 18; }
      doc.text(l, lm, y);
      y += sz * 0.44;
    });
    y += 1.5;
  };

  const sec = (lbl: string) => {
    y += 3;
    doc.setFillColor(83, 74, 183);
    doc.rect(lm, y - 3.5, maxW, 6.5, 'F');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#FFFFFF');
    doc.text(lbl.toUpperCase(), lm + 2, y + 0.5);
    y += 7;
    doc.setTextColor('#1A1A18');
  };

  const t = (k: string) => {
    const map: Record<string, Record<Lang, string>> = {
      eid:     { es: 'N° entrada', en: 'Entry #' },
      edate:   { es: 'Fecha',      en: 'Date' },
      eauth:   { es: 'Autor',      en: 'Author' },
      eprj:    { es: 'Proyecto',   en: 'Project' },
      etit:    { es: 'Título',     en: 'Title' },
      batch:   { es: 'Lote',       en: 'Batch' },
      pcode:   { es: 'Producto',   en: 'Product' },
      op:      { es: 'Operador',   en: 'Operator' },
      docn:    { es: 'Doc.',       en: 'Doc.' },
      procref: { es: 'Ref. proceso', en: 'Process ref.' },
      rev:     { es: 'Rev.',       en: 'Rev.' },
      mq:      { es: 'Cant.',      en: 'Qty' },
      ml:      { es: 'Lote',       en: 'Lot' },
      mx:      { es: 'Cad.',       en: 'Exp.' },
      ec:      { es: 'Calibración', en: 'Calibration' },
      nocal:   { es: 'Sin fecha',  en: 'No date' },
      certrec: { es: 'REGISTRO CERTIFICADO DE LABORATORIO', en: 'CERTIFIED LABORATORY RECORD' },
      genon:   { es: 'Generado el', en: 'Generated on' },
      header:  { es: 'Encabezado', en: 'Header' },
      mats:    { es: 'Materiales y Reactivos', en: 'Materials & Reagents' },
      equip:   { es: 'Equipos',    en: 'Equipment' },
      env:     { es: 'Condiciones Ambientales', en: 'Environmental Conditions' },
      proc:    { es: 'Procedimiento', en: 'Procedure' },
      obs:     { es: 'Observaciones', en: 'Observations' },
      dev:     { es: 'Desviaciones', en: 'Deviations' },
      conc:    { es: 'Conclusiones', en: 'Conclusions' },
      refs:    { es: 'Referencias', en: 'References' },
      chktit:  { es: 'Lista de verificación', en: 'Compliance checklist' },
      signtit: { es: 'Firma y cierre', en: 'Sign & close' },
      photo:   { es: 'Evidencia fotográfica', en: 'Photographic evidence' },
    };
    return map[k]?.[lang] ?? k;
  };

  // Header band
  doc.setFillColor(238, 237, 254);
  doc.rect(0, 0, 210, 22, 'F');
  nl(`LabLog — ${t('certrec')}`, 13, true, '#534AB7');
  nl(`${nm.label} · ${nm.full[lang]} · ${entry.entryNum}`, 8, false, '#534AB7');
  y = 26;

  // Main content
  sec(t('header'));
  nl(`${t('eid')}: ${entry.entryNum}   ${t('edate')}: ${fmtDate(entry.date, lang)}`);
  nl(`${t('eauth')}: ${entry.author}   ${t('eprj')}: ${entry.projectName}`);
  nl(`${t('etit')}: ${entry.title}`);
  if (entry.norms.includes('GMP')) nl(`${t('batch')}: ${entry.batch}   ${t('pcode')}: ${entry.productCode}   ${t('op')}: ${entry.operator}`);
  if (entry.norms.includes('ISO')) nl(`${t('docn')}: ${entry.docNum}   ${t('procref')}: ${entry.processRef}   ${t('rev')}: ${entry.revision}`);

  if (entry.objective) { sec(t('eobj' in t ? 'eobj' : 'obs')); nl(entry.objective); }

  const mats = entry.materials?.filter(m => m.name);
  if (mats?.length) {
    sec(t('mats'));
    mats.forEach(m => nl(`• ${m.name} | ${t('mq')}: ${m.qty} | ${t('ml')}: ${m.lot} | ${t('mx')}: ${m.exp} | ${m.supplier}`));
  }

  const eqs = entry.equipment?.filter(q => q.name);
  if (eqs?.length) {
    sec(t('equip'));
    eqs.forEach(q => nl(`• ${q.name} | ${q.model} | ${t('ec')}: ${q.cal || t('nocal')}`));
  }

  if (entry.env?.temp) {
    sec(t('env'));
    nl(`T°: ${entry.env.temp}°C  ·  HR: ${entry.env.hum}%  ·  P: ${entry.env.pressure} kPa`);
  }

  if (entry.procedure)    { sec(t('proc'));  nl(entry.procedure); }
  if (entry.observations) { sec(t('obs'));   nl(entry.observations); }
  if (entry.deviations)   { sec(t('dev'));   nl(entry.deviations); }
  if (entry.conclusions)  { sec(t('conc'));  nl(entry.conclusions); }
  if (entry.references)   { sec(t('refs'));  nl(entry.references); }

  // Checklist — unified across all norms
  if (entry.checklist && Object.keys(entry.checklist).length) {
    const normLabel = entry.norms.join(' + ');
    sec(`${t('chktit')} — ${normLabel}`);
    const { getUnifiedChecklist } = await import('@/norms');
    getUnifiedChecklist(entry.norms).forEach(c =>
      nl(`${entry.checklist[c.id] ? '[✓]' : '[ ]'} ${c[lang]}`)
    );
  }

  // Signature
  if (entry.signed) {
    sec(t('signtit'));
    nl(`${entry.author} · ${entry.authorTitle ?? ''}`);
    nl(fmtDate(entry.signedAt, lang));
    nl(`SHA-256: ${entry.hash}`, 7, false, '#888780');
  }

  // Image appendix — separate page, does not interrupt text flow
  if (entry.images?.length) {
    doc.addPage();
    y = 18;
    doc.setFillColor(83, 74, 183);
    doc.rect(lm, y - 3.5, maxW, 6.5, 'F');
    doc.setFontSize(8); doc.setFont('helvetica', 'bold'); doc.setTextColor('#FFFFFF');
    doc.text(t('photo').toUpperCase(), lm + 2, y + 0.5);
    y += 10; doc.setTextColor('#1A1A18');
    try {
      const imgData = entry.images[0];
      const fmt = imgData.startsWith('data:image/png') ? 'PNG' : 'JPEG';
      doc.addImage(imgData, fmt, lm, y, maxW, Math.min(maxW * 0.75, 270 - y));
    } catch {
      doc.setFontSize(9); doc.setFont('helvetica', 'normal');
      doc.text(lang === 'es' ? '[Imagen no embebida]' : '[Image not embedded]', lm, y + 10);
    }
  }

  // Footer on all pages
  const pg = doc.getNumberOfPages();
  for (let i = 1; i <= pg; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor('#BBBBBB');
    doc.text(`LabLog · ${t('genon')} ${fmtDate(new Date().toISOString(), lang)} · ${i}/${pg}`, lm, 290);
    doc.text(`Integrity: ${entry.hash?.slice(0, 40) ?? ''}`, lm, 293);
  }

  doc.save(`LabLog_${entry.entryNum}.pdf`);
};
