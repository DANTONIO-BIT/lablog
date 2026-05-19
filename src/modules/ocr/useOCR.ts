import type { ParsedOCR } from '@/types';

// ── Text cleaning ──────────────────────────────────────────────────────────
export const cleanOCR = (raw: string): string =>
  raw.replace(/\r\n|\r/g, '\n')
     .replace(/[ \t]+/g, ' ')
     .replace(/\n{3,}/g, '\n\n')
     .replace(/^\s+|\s+$/gm, '')
     .trim();

// ── Voice parser — keyword-based, tuned for natural speech (ES + EN) ───────
// Detects section transitions without requiring explicit headers or colons.
// Patterns anchor to sentence-start after text is split by sentence boundaries.

interface VoicePattern { field: keyof ParsedOCR; res: RegExp[] }

const VOICE_PATTERNS: VoicePattern[] = [
  {
    field: 'title',
    res: [
      /^(?:título|titulo)\s*[:\-–]\s*/i,
      /^el\s+(?:título|titulo)\s+(?:del\s+experimento\s+)?(?:es|fue|será)\s+/i,
      /^(?:práctica|practica)\s+(?:n[úu]mero\s+|\s*n°\s*|\s*#\s*)?\d+\s*[:\-–]?\s*/i,
      /^(?:experimento|experiencia|ensayo|reporte|lab(?:oratorio)?)\s*[:\-–]\s*/i,
      /^esta\s+práctica\s+(?:se\s+(?:titula|llama)|trata\s+(?:de|sobre))\s+/i,
      /^title\s*[:\-]\s*/i,
      /^(?:experiment|lab(?:oratory)?|report)\s+(?:title\s*[:\-]\s*|is\s+(?:called\s+)?)/i,
    ],
  },
  {
    field: 'objective',
    res: [
      /^objetivo(?:s)?\s*(?:principal(?:es)?\s*)?[:\-–]\s*/i,
      /^el\s+objetivo\s+(?:(?:principal\s+)?de\s+(?:este|esta)\s+(?:experimento|práctica|practica|ensayo)\s+)?(?:es|fue|era)\s+/i,
      /^como\s+objetivo\s+(?:se\s+(?:tiene|plantea|busca)\s+|(?:principal\s+)?(?:es|fue)\s+)/i,
      /^la\s+hip[oó]tesis\s*(?:[:\-]\s*|(?:planteada\s+)?(?:es|fue)\s+(?:que\s+)?)/i,
      /^(?:se\s+)?(?:busca|pretende|intenta|propone)\s+(?:determinar|medir|analizar|estudiar|evaluar|cuantificar|identificar|comparar|verificar|establecer)\s+/i,
      /^el\s+prop[oó]sito\s+(?:de\s+(?:este|esta)\s+(?:experimento|práctica)\s+)?(?:es|fue)\s+/i,
      /^la\s+finalidad\s+(?:de\s+(?:este|esta)\s+(?:experimento|práctica)\s+)?(?:es|fue)\s+/i,
      /^objective\s*[:\-]\s*/i,
      /^(?:hypothesis|hypotheses)\s*[:\-]\s*/i,
      /^the\s+(?:main\s+)?objective\s+(?:of\s+this\s+experiment\s+)?(?:is|was)\s+/i,
      /^(?:the\s+)?(?:goal|aim|purpose)\s+(?:of\s+this\s+(?:experiment|lab)\s+)?(?:is|was)\s+/i,
      /^(?:we\s+)?(?:aim|seek|intend)\s+to\s+/i,
    ],
  },
  {
    field: 'procedure',
    res: [
      /^procedimiento(?:s)?\s*(?:experimental\s*)?[:\-–]\s*/i,
      /^metodolog[íi]a\s*[:\-–]\s*/i,
      /^m[ée]todo\s*(?:utilizado\s*)?[:\-–]\s*/i,
      /^el\s+procedimiento\s+(?:(?:experimental\s+)?(?:es|fue|consiste|consistió)\s+(?:en\s+)?)/i,
      /^los\s+pasos\s+(?:a\s+seguir\s+)?(?:son|fueron|seguidos\s+(?:son|fueron))\s+/i,
      /^a\s+continuación\s+(?:se\s+(?:describe|detallan?)\s+)?(?:los\s+pasos\s+)?/i,
      /^(?:se\s+)?(?:procedió|comenzó|inició|empezó)\s+(?:por|a)\s+/i,
      /^(?:primero\s+se|en\s+primer\s+lugar\s+se)\s+/i,
      /^procedure\s*[:\-]\s*/i,
      /^(?:method|protocol|methodology)\s*[:\-]\s*/i,
      /^(?:the\s+)?procedure\s+(?:is|was|consists?\s+of)\s+/i,
      /^(?:steps?\s+(?:followed|used)\s*[:\-]\s*|the\s+steps?\s+(?:are|were)\s+)/i,
    ],
  },
  {
    field: 'observations',
    res: [
      /^observaciones?\s*[:\-–]\s*/i,
      /^resultados?\s*(?:obtenidos?\s*)?[:\-–]\s*/i,
      /^datos?\s*(?:obtenidos?\s*|registrados?\s*)?[:\-–]\s*/i,
      /^mediciones?\s*[:\-–]\s*/i,
      /^(?:se\s+)?observ[oó]\s+(?:que\s+)?/i,
      /^(?:los\s+)?resultados?\s+(?:obtenidos?\s+)?(?:fueron?|mostraron?|indicaron?|arrojaron?|revelan?)\s+/i,
      /^(?:se\s+)?(?:midi[oó]|obtiene|obtuvo|registr[oó]|detect[oó])\s+/i,
      /^el\s+valor\s+(?:obtenido|medido|registrado|de\s+\w+)\s+(?:fue|es|resultó\s+ser)\s+/i,
      /^la\s+(?:lectura|medición|medida|concentración|temperatura|presión)\s+(?:obtenida\s+)?(?:fue|es)\s+/i,
      /^(?:al\s+(?:medir|analizar|observar|revisar)\s+)/i,
      /^observations?\s*[:\-]\s*/i,
      /^results?\s*[:\-]\s*/i,
      /^(?:data|measurements?|readings?|findings?)\s*[:\-]\s*/i,
      /^(?:we\s+)?observed\s+(?:that\s+)?/i,
      /^the\s+results?\s+(?:showed?|indicated?|revealed?|demonstrated?)\s+/i,
      /^(?:we\s+)?measured\s+/i,
    ],
  },
  {
    field: 'conclusions',
    res: [
      /^conclusiones?\s*[:\-–]\s*/i,
      /^en\s+conclusi[oó]n\s*[,:\-–]?\s*/i,
      /^como\s+conclusi[oó]n\s*[,:\-–]?\s*/i,
      /^a\s+modo\s+de\s+conclusi[oó]n\s*[,:\-–]?\s*/i,
      /^(?:se\s+)?concluye?\s+(?:que\s+)?/i,
      /^(?:se\s+)?concluy[oó]\s+(?:que\s+)?/i,
      /^(?:por\s+(?:lo\s+)?tanto|en\s+consecuencia|por\s+ende)\s*[,:\-–]?\s*/i,
      /^el\s+experimento\s+(?:demostró|comprobó|confirmó|evidenció|mostró)\s+(?:que\s+)?/i,
      /^(?:los\s+)?resultados?\s+(?:indican?|demuestran?|sugieren?|confirman?)\s+que\s+/i,
      /^esto\s+(?:demuestra|indica|confirma|sugiere)\s+que\s+/i,
      /^conclusions?\s*[:\-]\s*/i,
      /^in\s+conclusion\s*[,:\-]?\s*/i,
      /^(?:we\s+)?conclude(?:d)?\s+(?:that\s+)?/i,
      /^(?:therefore|thus|hence|consequently)\s*[,:\-]?\s*/i,
      /^the\s+(?:data|results?)\s+(?:suggest|indicate|demonstrate|show|confirm)\s+(?:that\s+)?/i,
    ],
  },
  {
    field: 'deviations',
    res: [
      /^desviaciones?\s*[:\-–]\s*/i,
      /^incidencias?\s*[:\-–]\s*/i,
      /^anomal[íi]as?\s*[:\-–]\s*/i,
      /^errores?\s*(?:detectados?\s*|presentados?\s*)?[:\-–]\s*/i,
      /^(?:se\s+)?present[oó]\s+(?:una?\s+)?(?:desviaci[oó]n|incidencia|anomal[íi]a|falla)\s*/i,
      /^(?:hubo|ocurri[oó]|surgi[oó])\s+(?:una?\s+)?(?:desviaci[oó]n|incidencia|anomal[íi]a|error|problema)\s*/i,
      /^el\s+(?:equipo|instrumento|aparato)\s+(?:fall[oó]|present[oó]\s+fallas?|no\s+funcion[oó])\s*/i,
      /^(?:se\s+)?(?:detect[oó]|observ[oó])\s+una?\s+(?:anomal[íi]a|irregularidad|desviaci[oó]n)\s*/i,
      /^deviations?\s*[:\-]\s*/i,
      /^incidents?\s*[:\-]\s*/i,
      /^(?:errors?|anomalies?|issues?|problems?)\s*(?:encountered\s*)?[:\-]\s*/i,
      /^there\s+(?:was|were)\s+(?:a\s+)?(?:deviation|incident|error|problem|issue)\s*/i,
    ],
  },
];

// Detect which field a sentence opens and strip the trigger phrase
const detectAndStrip = (s: string): { field: keyof ParsedOCR; content: string } | null => {
  for (const { field, res } of VOICE_PATTERNS) {
    for (const re of res) {
      const m = s.match(re);
      if (m) return { field, content: s.slice(m[0].length).trim() };
    }
  }
  return null;
};

// Split text into sentences without lookbehind (Safari 15 compat)
const splitSentences = (text: string): string[] =>
  text
    .replace(/\n+/g, '. ')
    .replace(/([.!?])\s+/g, '$1\n')
    .split('\n')
    .map(s => s.replace(/^[,;:\s.]+|[,;:\s.]+$/g, '').trim())
    .filter(s => s.length > 2);

// Voice-specific parser: handles natural speech without explicit headers
export const parseVoice = (raw: string): ParsedOCR => {
  const result: ParsedOCR = { title: '', objective: '', procedure: '', observations: '', conclusions: '', deviations: '' };
  const text = cleanOCR(raw);
  if (!text.trim()) return result;

  const sentences = splitSentences(text);
  if (!sentences.length) { result.observations = text.trim(); return result; }

  let currentField: keyof ParsedOCR | null = null;
  const fieldBuckets: Partial<Record<keyof ParsedOCR, string[]>> = {};
  const orphans: string[] = [];

  for (const sentence of sentences) {
    const detected = detectAndStrip(sentence);
    if (detected) {
      currentField = detected.field;
      if (!fieldBuckets[currentField]) fieldBuckets[currentField] = [];
      if (detected.content) fieldBuckets[currentField]!.push(detected.content);
    } else if (currentField) {
      fieldBuckets[currentField]!.push(sentence);
    } else {
      orphans.push(sentence);
    }
  }

  // Orphaned text before any trigger: short → title, long → observations
  if (orphans.length) {
    const orphanText = orphans.join(' ').trim();
    if (orphanText.length < 130 && !orphanText.match(/[.!?].+[.!?]/)) {
      result.title = orphanText;
    } else {
      fieldBuckets.observations = [orphanText, ...(fieldBuckets.observations ?? [])];
    }
  }

  for (const field of Object.keys(fieldBuckets) as Array<keyof ParsedOCR>) {
    result[field] = fieldBuckets[field]!.join(' ').trim();
  }

  return result;
};

// ── Field pattern map ──────────────────────────────────────────────────────
const FIELD_PATTERNS: Array<{ field: keyof ParsedOCR; keys: string[] }> = [
  { field: 'objective',    keys: ['objetivo','hipótesis','hipotesis','propósito','proposito','meta','finalidad','objective','hypothesis','purpose','aim','goal'] },
  { field: 'procedure',   keys: ['procedimiento','metodología','metodologia','método','metodo','protocolo','pasos','técnica','tecnica','procedure','method','methodology','protocol','steps','technique'] },
  { field: 'observations',keys: ['observaciones','resultados','datos','mediciones','hallazgos','observations','results','data','measurements','findings','registro'] },
  { field: 'conclusions', keys: ['conclusiones','conclusión','conclusion','discusión','discusion','análisis','analisis','interpretación','conclusions','discussion','analysis','interpretation'] },
  { field: 'deviations',  keys: ['desviaciones','incidencias','errores','anomalías','anomalias','deviations','incidents','errors','anomalies','issues'] },
];

const matchField = (line: string): keyof ParsedOCR | null => {
  const low = line.toLowerCase().replace(/[:\.\)\d\s#\-]/g, '');
  for (const { field, keys } of FIELD_PATTERNS) {
    if (keys.some(k => low.includes(k.replace(/\s/g, '')))) return field;
  }
  return null;
};

const isHeader = (line: string): boolean => {
  const l = line.trim();
  if (!l || l.length < 2) return false;
  if (l.endsWith(':') && l.length < 80) return true;
  const caps = (l.match(/[A-ZÁÉÍÓÚÑ]/g) ?? []).length;
  if (l === l.toUpperCase() && caps >= 3 && l.length < 55) return true;
  if (/^\d{1,2}[\.\)]\s+[A-ZÁÉÍÓÚÑA-Z]/.test(l) && l.length < 75) return true;
  if (/^#{1,3}\s+\S/.test(l)) return true;
  return false;
};

// ── Parser ─────────────────────────────────────────────────────────────────
export const parseOCR = (raw: string): ParsedOCR => {
  const txt = cleanOCR(raw);
  const lines = txt.split('\n');
  const result: ParsedOCR = { title: '', objective: '', procedure: '', observations: '', conclusions: '', deviations: '' };

  interface Section { field: keyof ParsedOCR | null; header: string; lines: string[] }
  const sections: Section[] = [];
  let cur: Section = { field: null, header: '', lines: [] };

  for (const line of lines) {
    const l = line.trim();
    if (isHeader(l)) {
      if (cur.lines.length > 0 || cur.header) sections.push(cur);
      cur = { field: matchField(l), header: l, lines: [] };
    } else {
      if (l) cur.lines.push(l);
      else if (cur.lines.length > 0) cur.lines.push('');
    }
  }
  if (cur.lines.length > 0 || cur.header) sections.push(cur);

  const orphaned: string[] = [];
  sections.forEach((s, idx) => {
    const content = s.lines.join('\n').trim().replace(/\n{3,}/g, '\n\n');
    if (!content) return;
    if (s.field) {
      result[s.field] = result[s.field] ? result[s.field] + '\n\n' + content : content;
    } else if (idx === 0) {
      const firstL = s.lines.find(l => l.trim());
      if (firstL && firstL.length < 130) {
        result.title = firstL.trim();
        const rest = s.lines.slice(s.lines.indexOf(firstL) + 1).join('\n').trim();
        if (rest) orphaned.push(rest);
      } else orphaned.push(content);
    } else orphaned.push(content);
  });

  if (orphaned.length > 0) {
    const extra = orphaned.join('\n\n');
    result.observations = result.observations ? result.observations + '\n\n' + extra : extra;
  }

  // Heuristic: numbered list with no proc header → procedure
  if (!result.procedure && result.observations) {
    const obsl = result.observations.split('\n');
    const numL = obsl.filter(l => /^\d+[\.\)]\s/.test(l.trim())).length;
    if (numL >= 3 && numL > obsl.filter(Boolean).length * 0.5) {
      result.procedure = result.observations;
      result.observations = '';
    }
  }
  return result;
};

