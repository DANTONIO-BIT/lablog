import type { Norm, NormConfig } from '@/types';

export const NORMS: Record<Norm, NormConfig> = {
  GLP: {
    label: 'GLP', cls: 'glp',
    full: { es: 'Buenas Prácticas de Laboratorio (OCDE/FDA)', en: 'Good Laboratory Practice (OECD/FDA)' },
    desc: { es: 'Investigación científica, estudios preclínicos, análisis académico o regulatorio', en: 'Scientific research, preclinical studies, academic or regulatory analysis' },
    chk: [
      { id:'env',    es:'Condiciones ambientales registradas (temperatura, humedad)',             en:'Environmental conditions recorded (temperature, humidity)' },
      { id:'eqcal',  es:'Todos los equipos tienen fecha de calibración vigente documentada',      en:'All equipment has documented, valid calibration date' },
      { id:'lots',   es:'Todos los reactivos incluyen número de lote y fecha de vencimiento',     en:'All reagents include lot number and expiry date' },
      { id:'proc',   es:'Procedimiento detallado, reproducible y con pasos numerados',            en:'Detailed, reproducible procedure with numbered steps' },
      { id:'obs',    es:'Observaciones y datos crudos registrados fielmente',                     en:'Observations and raw data faithfully recorded' },
      { id:'dev',    es:'Desviaciones (si existen) documentadas con causa y acción correctiva',  en:'Deviations (if any) documented with cause and corrective action' },
      { id:'sig',    es:'Firma del investigador responsable consignada',                          en:'Responsible investigator signature provided' },
    ],
  },
  GMP: {
    label: 'GMP', cls: 'gmp',
    full: { es: 'Buenas Prácticas de Manufactura (ICH Q7 / EU GMP)', en: 'Good Manufacturing Practice (ICH Q7 / EU GMP)' },
    desc: { es: 'Manufactura farmacéutica, producción industrial, control de calidad de lotes', en: 'Pharmaceutical manufacturing, industrial production, batch quality control' },
    chk: [
      { id:'batch',  es:'Número de lote asignado y documentado',                                  en:'Batch number assigned and documented' },
      { id:'pid',    es:'Código de producto / materia prima identificados',                       en:'Product code / raw material identified' },
      { id:'op',     es:'Operador identificado, autorizado y registrado',                         en:'Operator identified, authorized and recorded' },
      { id:'verif',  es:'Segunda firma de verificación/revisión registrada',                      en:'Second verification/review signature recorded' },
      { id:'env',    es:'Condiciones ambientales dentro de especificación (T°, HR, presión)',     en:'Environmental conditions within specification (temp, RH, pressure)' },
      { id:'eqq',    es:'Equipos con calificación IQ/OQ/PQ vigente y registrada',               en:'Equipment with valid and recorded IQ/OQ/PQ qualification' },
      { id:'dev',    es:'Desviaciones, OOT u OOS documentadas según procedimiento',              en:'Deviations, OOT or OOS documented per procedure' },
      { id:'sop',    es:'Referencia al SOP / MFR / instrucción de trabajo utilizada',           en:'Reference to SOP / MFR / work instruction used' },
    ],
  },
  ISO: {
    label: 'ISO 9001', cls: 'iso',
    full: { es: 'Sistema de Gestión de Calidad ISO 9001:2015', en: 'Quality Management System ISO 9001:2015' },
    desc: { es: 'Laboratorios de ensayo/calibración, gestión de calidad, auditorías internas', en: 'Testing/calibration labs, quality management, internal audits' },
    chk: [
      { id:'docn',   es:'Número de documento controlado asignado (según sistema documental)',    en:'Controlled document number assigned (per document system)' },
      { id:'pref',   es:'Proceso referenciado en el mapa de procesos del SGC',                   en:'Process referenced in QMS process map' },
      { id:'proc',   es:'Procedimiento conforme al proceso documentado en el SGC',               en:'Procedure conforms to QMS documented process' },
      { id:'nc',     es:'No conformidades verificadas, referenciadas o descartadas explícitamente', en:'Non-conformances checked, referenced or explicitly ruled out' },
      { id:'creq',   es:'Requisitos del cliente y/o de la norma satisfechos',                   en:'Customer and/or standard requirements met' },
      { id:'appr',   es:'Aprobación del responsable de calidad registrada',                      en:'Quality manager approval recorded' },
    ],
  },
};

export const normColor: Record<Norm, string> = {
  GLP: 'text-success bg-success-light',
  GMP: 'text-primary bg-primary-light',
  ISO: 'text-warning bg-warning-light',
};

export interface UnifiedCheckItem {
  id: string;
  es: string;
  en: string;
  norms: Norm[];
}

// Merges checklists from multiple norms, deduplicating by item id.
// Items shared across norms (e.g. 'env', 'dev') appear once, tagged with all requiring norms.
export const getUnifiedChecklist = (norms: Norm[]): UnifiedCheckItem[] => {
  const map = new Map<string, UnifiedCheckItem>();
  for (const norm of norms) {
    for (const item of NORMS[norm].chk) {
      const existing = map.get(item.id);
      if (existing) {
        existing.norms.push(norm);
      } else {
        map.set(item.id, { id: item.id, es: item.es, en: item.en, norms: [norm] });
      }
    }
  }
  return Array.from(map.values());
};
