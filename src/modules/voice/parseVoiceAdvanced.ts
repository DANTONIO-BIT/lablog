/**
 * Advanced voice transcript parser — keyword/regex only, no AI.
 *
 * Pipeline:
 *  1. Strip voice fillers ("eh", "okay", "escuchando actualmente"…)
 *  2. Detect field transitions (title, objective, procedure, observations…)
 *  3. Format each field as readable markdown (bullet points, date context)
 *  4. Extract materials/reagents into a Material[] for the form table
 */

import { cleanOCR, parseVoice } from '@/modules/ocr/useOCR';
import type { Material, ParsedOCR } from '@/types';

export interface VoiceResult {
  text: string;
  parsed: ParsedOCR;
  materials: Material[];
}

// ─── 1. Filler removal ────────────────────────────────────────────────────────

const FILLERS: RegExp[] = [
  /escuchando\s+actualmente\s*/gi,
  /como\s+te\s+(?:digo|menciono)\s*/gi,
  /o\s+sea\s+que\s*/gi,
  /es\s+decir\s+que\s*/gi,
  /\bo\s+sea\b\s*/gi,
  /\bpues\s+bien\b\s*/gi,
  /\bbueno\s+pues\b\s*/gi,
  /\bentonces\s+pues\b\s*/gi,
  /\bsí\s+okay\b\s*/gi,
  /\b(?:okay|okey)\b\s*/gi,
  /\beh\s+/gi,
  /\s+eh\b/gi,
  /\bhmm?\b\s*/gi,
  /\bajá\s*/gi,
  /\bmhm\b\s*/gi,
  // Repeated words ("este este este", "que que")
  /\b(\w{2,})\s+\1\s+\1\b/gi,
  /\b(\w{3,})\s+\1\b/gi,
];

const removeFillersAndNormalize = (raw: string): string => {
  let t = raw;
  for (const re of FILLERS) t = t.replace(re, ' ');
  return t
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .replace(/([.!?])\s*/g, '$1 ')
    .trim();
};

// ─── 2. List & bullet formatting ─────────────────────────────────────────────

// Spoken list connectors that signal a new bullet item
const LIST_CONNECTORS = /[,;]\s+(?:y\s+también|también|además(?:\s+de)?|por\s+otro\s+lado|asimismo|de\s+igual\s+(?:forma|manera))\s+|(?:^|\.\s+)(?:y\s+también|además|por\s+otro\s+lado)\s+/gi;

// Spoken ordinals that signal a new bullet
const ORDINAL_MARKERS = /\b(primero|en\s+primer\s+lugar|como\s+primer\s+punto?|como\s+punto\s+(?:uno|1))[,:]?\s+/gi;
const ORDINAL_NEXT    = /\b(segundo|en\s+segundo\s+lugar|tercero|cuarto|quinto|sexto|séptimo|octavo|noveno|décimo|como\s+punto\s+\d+|finalmente|por\s+último|luego\s+se|luego|después\s+se|después|posteriormente|a\s+continuación)[,:]?\s+/gi;

// Detect if a text block reads like a list (multiple "y también", ordinals, enumerations)
const isListLike = (text: string): boolean => {
  const connectors  = (text.match(/\b(?:y\s+también|además|por\s+otro\s+lado|asimismo)\b/gi) ?? []).length;
  const ordinals    = (text.match(/\b(?:primero|segundo|tercero|cuarto|quinto|finalmente|por\s+último)\b/gi) ?? []).length;
  const sequentials = (text.match(/\b(?:luego|después|posteriormente|a\s+continuación)\b/gi) ?? []).length;
  const commas      = (text.match(/,\s+(?=[a-záéíóúüñ])/gi) ?? []).length;
  return connectors >= 2 || ordinals >= 2 || sequentials >= 2 || commas >= 2;
};

const formatAsBullets = (text: string): string => {
  if (!isListLike(text)) return text.trim();

  // Split by ordinal markers first
  let t = text
    .replace(ORDINAL_MARKERS, '|||BULLET||| ')
    .replace(ORDINAL_NEXT, '|||BULLET||| ')
    .replace(LIST_CONNECTORS, '|||BULLET||| ');

  const items = t
    .split('|||BULLET|||')
    .map(s => s.trim())
    .filter(s => s.length > 2);

  if (items.length < 2) return text.trim();
  return items.map(i => `- ${i}`).join('\n');
};

// ─── 3. Date detection & context tagging ─────────────────────────────────────

// Matches "el 26/3", "el día 28 del 03", "fecha 01/04", "el día 01 de abril"
const DATE_MARKER = /\b(?:el\s+d[íi]a\s+|el\s+|fecha\s+(?:del?\s+)?|d[íi]a\s+)(\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?|\d{1,2}\s+del?\s+\d{1,2}(?:\s+de\s+\d{4})?)\b/gi;

// Wrap date mentions so they appear prominently in the field text
const tagDates = (text: string): string =>
  text.replace(DATE_MARKER, (_, date) => `**[${date.trim()}]**`);

// ─── 4. Title extraction from speech ─────────────────────────────────────────

const TITLE_SPEECH_PATTERNS: RegExp[] = [
  /^hoy\s+(?:realic[eé]|hice|trabaj[eé]\s+en|llev[eé]\s+a\s+cabo)\s+(?:el\s+)?(?:ensayo\s+|experimento\s+|la\s+práctica\s+)?(.+?)(?:\.|,|$)/i,
  /^(?:registro|informe|reporte)\s+(?:de\s+|del?\s+)?(?:hoy\s+)?(.+?)(?:\.|,|$)/i,
  /^(?:el\s+)?(?:ensayo|experimento|práctica|lab(?:oratorio)?)\s+(?:de\s+hoy\s+(?:es|fue)\s+|(?:se\s+(?:titula|llama)\s+))?(.+?)(?:\.|,|$)/i,
  /^(?:registro\s+(?:actual|diario|de\s+tareas?))\s+(?:(?:por\s+)?d[íi]a\s+)?(.+?)(?:\.|,|$)/i,
  /^hoy\s+(?:es|fue)\s+(?:el\s+d[íi]a\s+de\s+)?(.+?)(?:\.|,|$)/i,
];

const extractSpeechTitle = (text: string): string | null => {
  for (const re of TITLE_SPEECH_PATTERNS) {
    const m = text.match(re);
    if (m?.[1] && m[1].trim().length > 3) return m[1].trim();
  }
  return null;
};

// ─── 5. Material / reagent extraction ────────────────────────────────────────

interface RawMaterial { name: string; qty: string; lot: string }

// Verbs that introduce a material being used
const MATERIAL_VERB_RE = /\b(?:añad[íi]|us[eé]|utilic[eé]|emple[eé]|agregu[eé]|incorpor[eé]|coloc[eé]|pus[eé]|tom[eé]|pipete[eé]|resuspend[íi]|disolv[íi]|prepar[eé])\b/i;

// Type nouns that precede a material name — stops at prepositions/articles
const _PREP = '(?!para\\b|con\\b|en\\b|al?\\b|de\\b|del?\\b|las?\\b|los?\\b|un\\b|una\\b|y\\b|o\\b|que\\b)';
const MATERIAL_NOUN_RE = new RegExp(
  `\\b(buffer|tampón|tampon|solución|solucion|enzima|reactivo|anticuerpo|substrato|sustrato|colorante|ácido|acido|sal\\b|gel\\b|agarosa|oligonucleótido|oligonucleotido|primer|cebador|sonda|proteína|proteina|plasmido|plásmido|antibiótico|antibiotico|cepa|bacteria)\\s+(${_PREP}[a-záéíóúüña-z0-9\\-]{2,25}(?:\\s+${_PREP}[a-záéíóúüña-z0-9\\-]{2,20})?)`,
  'gi'
);

// Inorganic salt compounds: "cloruro de sodio", "sulfuro de plata"
const INORGANIC_RE = /\b((?:sulfuro|sulfato|cloruro|nitrato|fosfato|acetato|hidróxido|hidroxido|carbonato|bicarbonato|citrato|bromuro|yoduro|fluoruro|óxido|oxido)\s+de\s+(?:[a-záéíóúüñ]{2,20}(?:\s+y\s+[a-záéíóúüñ]{2,20})?))\b/gi;

// Quantity patterns (must appear near material)
const QTY_RE = /(\d+(?:[.,]\d+)?\s*(?:µl|µL|mL|ml|ul|uL|L\b|g\b|mg|µg|ng|µM|mM|nM|M\b|U\/mL|U\b|unidades?))/i;

// Lot number
const LOT_RE = /\blote\s+n?[°º]?\s*([a-zA-Z0-9\-]{2,20})\b/i;

// Extract a quantity and lot from a sentence window
const extractQtyLot = (sentence: string): { qty: string; lot: string } => {
  const qty = sentence.match(QTY_RE)?.[1] ?? '';
  const lot = sentence.match(LOT_RE)?.[1] ?? '';
  return { qty, lot };
};

// Split by sentence boundaries (Safari-safe, no lookbehind)
const toSentences = (text: string): string[] =>
  text.replace(/([.!?])\s+/g, '$1\n').split('\n').map(s => s.trim()).filter(Boolean);

const extractMaterials = (text: string): RawMaterial[] => {
  const found: RawMaterial[] = [];
  const sentences = toSentences(text);

  for (let i = 0; i < sentences.length; i++) {
    const s = sentences[i];
    const nextS = sentences[i + 1] ?? '';

    // Check for inorganic compounds first (most specific)
    INORGANIC_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = INORGANIC_RE.exec(s)) !== null) {
      const { qty, lot } = extractQtyLot(s + ' ' + nextS);
      found.push({ name: m[1].trim(), qty, lot });
    }

    // Check for "type noun + name" (buffer TE, enzima EcoRI…)
    MATERIAL_NOUN_RE.lastIndex = 0;
    while ((m = MATERIAL_NOUN_RE.exec(s)) !== null) {
      const fullName = `${m[1]} ${m[2]}`.trim();
      // Skip if already captured as inorganic
      if (!found.some(f => f.name.toLowerCase() === fullName.toLowerCase())) {
        const { qty, lot } = extractQtyLot(s + ' ' + nextS);
        found.push({ name: fullName, qty, lot });
      }
    }

    // Check for material verb + object
    if (MATERIAL_VERB_RE.test(s)) {
      // Match: verb [qty] [de] [name] [para|con|y|,|.]
      const verbObjRe = /(?:añad[íi]|us[eé]|utilic[eé]|emple[eé]|agregu[eé]|incorpor[eé]|coloc[eé]|pus[eé]|tom[eé]|pipete[eé])\s+(?:(\d+[.,]?\d*\s*(?:µl|µL|mL|ml|g|mg|µg|ng)\s+de\s+))?([a-záéíóúüñ][a-záéíóúüñ\s\-]{2,40}?)(?:\s+(?:para|con|en|al?\b|y\b)|\.|,|$)/gi;
      verbObjRe.lastIndex = 0;
      while ((m = verbObjRe.exec(s)) !== null) {
        const qty  = m[1]?.trim() ?? '';
        const name = m[2].trim();
        // Skip very generic or short matches
        if (name.split(' ').length <= 5 && name.length > 3 && !/^(el|la|los|las|un|una|uno)$/.test(name)) {
          const lot = extractQtyLot(s + ' ' + nextS).lot;
          if (!found.some(f => f.name.toLowerCase() === name.toLowerCase())) {
            found.push({ name, qty, lot });
          }
        }
      }
    }

    // Standalone lot number → attach to last found material
    const lotM = s.match(LOT_RE);
    if (lotM && found.length && !found[found.length - 1].lot) {
      found[found.length - 1].lot = lotM[1];
    }
  }

  // Deduplicate
  const seen = new Set<string>();
  return found.filter(m => {
    const key = m.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// ─── 6. Field-level markdown formatting ───────────────────────────────────────

export const formatField = (field: keyof ParsedOCR, content: string): string => {
  if (!content.trim()) return '';
  const dated = tagDates(content);
  if (field === 'objective' || field === 'procedure' || field === 'conclusions') {
    return formatAsBullets(dated);
  }
  return dated;
};

// ─── 7. Main export ───────────────────────────────────────────────────────────

export const parseVoiceAdvanced = (raw: string): VoiceResult => {
  const empty: ParsedOCR = { title: '', objective: '', procedure: '', observations: '', conclusions: '', deviations: '' };

  if (!raw.trim()) return { text: '', parsed: empty, materials: [] };

  // Step 1: clean fillers
  const cleaned = cleanOCR(removeFillersAndNormalize(raw));

  // Step 2: field segmentation (existing voice parser)
  const parsed = parseVoice(cleaned);

  // Step 3: try to improve title extraction with speech-specific patterns
  if (!parsed.title) {
    const speechTitle = extractSpeechTitle(cleaned);
    if (speechTitle) parsed.title = speechTitle;
  }

  // Step 4: format each field
  const fields = Object.keys(parsed) as Array<keyof ParsedOCR>;
  for (const f of fields) {
    parsed[f] = formatField(f, parsed[f]);
  }

  // Step 5: extract materials (from the full cleaned text, not just observations)
  const rawMaterials = extractMaterials(cleaned);
  const materials: Material[] = rawMaterials.map(m => ({
    name: m.name,
    qty:  m.qty,
    lot:  m.lot,
    exp:  '',
    supplier: '',
  }));

  // Step 6: build display text from parsed fields
  const parts: string[] = [];
  if (parsed.title)        parts.push(`**${parsed.title}**`);
  if (parsed.objective)    parts.push(`Objetivo:\n${parsed.objective}`);
  if (parsed.procedure)    parts.push(`Procedimiento:\n${parsed.procedure}`);
  if (parsed.observations) parts.push(`Observaciones:\n${parsed.observations}`);
  if (parsed.conclusions)  parts.push(`Conclusiones:\n${parsed.conclusions}`);
  if (parsed.deviations)   parts.push(`Desviaciones:\n${parsed.deviations}`);
  if (materials.length)    parts.push(`Materiales detectados:\n${materials.map(m => `- ${m.name}${m.qty ? ` (${m.qty})` : ''}${m.lot ? ` Lote: ${m.lot}` : ''}`).join('\n')}`);

  return { text: parts.join('\n\n'), parsed, materials };
};
