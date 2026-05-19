import { parseOCR, cleanOCR } from '@/modules/ocr/useOCR';
import type { ParsedOCR } from '@/types';

const OLLAMA_BASE = 'http://localhost:11434';

// Models confirmed to do actual text transcription (not just image description)
// moondream and deepseek-ocr excluded from auto-selection — they describe images, not transcribe text
const VISION_MODEL_PRIORITY = [
  'llava-phi3',      // 3.8B, best lightweight OCR
  'llava',           // 7B, solid OCR
  'llama3.2-vision', // 11B, best quality
  'minicpm-v',
  'bakllava',
  'deepseek-vl',
  'qwen2-vl',
  'cogvlm',
  'moondream',       // describes images, not OCR — last resort
  'deepseek-ocr',    // returns empty for images — last resort
];

export const checkOllama = async (): Promise<boolean> => {
  try {
    // Step 1: basic GET connectivity
    const r = await fetch(`${OLLAMA_BASE}/api/tags`, {
      signal: AbortSignal.timeout(2500),
    });
    if (!r.ok) return false;

    // Step 2: POST+JSON CORS check — the actual OCR call uses POST with Content-Type:application/json
    // which triggers a preflight. Ollama needs OLLAMA_ORIGINS="*" for this to pass.
    // We use /api/show with an empty name — it returns 400 but that proves CORS works.
    await fetch(`${OLLAMA_BASE}/api/show`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '' }),
      signal: AbortSignal.timeout(2000),
    });
    return true;
  } catch {
    // TypeError (CORS failure) or AbortError (timeout) — Ollama not usable from browser
    return false;
  }
};

export const listVisionModels = async (): Promise<string[]> => {
  const r = await fetch(`${OLLAMA_BASE}/api/tags`, { signal: AbortSignal.timeout(3000) });
  const body = await r.json() as { models?: Array<{ name: string }> };
  return (body.models ?? [])
    .map(m => m.name)
    .filter(n => VISION_MODEL_PRIORITY.some(v => n.toLowerCase().includes(v)));
};

export const selectBestModel = (models: string[]): string => {
  for (const prio of VISION_MODEL_PRIORITY) {
    const found = models.find(m => m.toLowerCase().includes(prio));
    if (found) return found;
  }
  return models[0] ?? '';
};

// Minimal prompt — proven to work with moondream 1.7B; parseOCR handles field distribution
const OCR_PROMPT = `Read all text in this image.`;

// Parse the model's text response using the existing OCR text parser
const parseTextResponse = (content: string): { text: string; parsed: ParsedOCR } => {
  const cleaned = cleanOCR(content);
  const parsed = parseOCR(cleaned);

  const parts: string[] = [];
  if (parsed.title)        parts.push(parsed.title);
  if (parsed.objective)    parts.push(`Objetivo:\n${parsed.objective}`);
  if (parsed.procedure)    parts.push(`Procedimiento:\n${parsed.procedure}`);
  if (parsed.observations) parts.push(`Observaciones:\n${parsed.observations}`);
  if (parsed.conclusions)  parts.push(`Conclusiones:\n${parsed.conclusions}`);
  if (parsed.deviations)   parts.push(`Desviaciones:\n${parsed.deviations}`);

  return { text: parts.join('\n\n') || cleaned, parsed };
};

// Resize image to max 1024px before sending — large phone photos cause VLMs to return empty
const fileToBase64 = (file: File, maxPx = 1024): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('FileReader failed'));
    reader.onload = e => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
        resolve(dataUrl.split(',')[1]);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });

// Try a single model — returns null if the model returns empty content
const tryModel = async (
  base64: string,
  model: string,
  onStatus?: (msg: string, progress: number) => void,
): Promise<{ text: string; parsed: ParsedOCR } | null> => {
  onStatus?.(`Enviando a Ollama (${model.split(':')[0]})…`, 25);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120_000);

  let resp: Response;
  try {
    resp = await fetch(`${OLLAMA_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        stream: false,
        messages: [{ role: 'user', content: OCR_PROMPT, images: [base64] }],
      }),
    });
  } catch (err) {
    clearTimeout(timer);
    const name = (err as Error)?.name;
    if (name === 'AbortError' || name === 'TypeError') {
      throw new Error('Ollama CORS error — run: OLLAMA_ORIGINS="*" ollama serve');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }

  if (!resp.ok) {
    const err = await resp.text().catch(() => resp.statusText);
    throw new Error(`Ollama ${resp.status}: ${err}`);
  }

  const data = await resp.json() as { message?: { content?: string } };
  const content = data.message?.content?.trim() ?? '';
  console.info(`[Ollama] ${model} → ${content.length} chars:`, content.slice(0, 120) || '(empty)');
  if (!content) return null; // model returned nothing — try next

  return parseTextResponse(content);
};

export const recognizeWithOllama = async (
  file: File,
  preferredModel: string,
  allModels: string[],
  onStatus?: (msg: string, progress: number) => void,
): Promise<{ text: string; parsed: ParsedOCR }> => {
  onStatus?.('Leyendo imagen…', 10);
  const base64 = await fileToBase64(file);
  console.info(`[Ollama] image resized → ${Math.round(base64.length / 1024)}KB base64`);

  // Build ordered list: preferred model first, then the rest by priority
  const ordered = [
    preferredModel,
    ...allModels.filter(m => m !== preferredModel),
  ].filter(Boolean);

  for (const model of ordered) {
    onStatus?.(`Probando ${model.split(':')[0]}…`, 20);
    const result = await tryModel(base64, model, onStatus);
    if (result) {
      onStatus?.('Reconocimiento completo', 100);
      return result;
    }
    // model returned empty — log and try next
    console.warn(`[Ollama] ${model} returned empty, trying next model`);
  }

  throw new Error('Ningún modelo Ollama produjo texto. Prueba con mejor iluminación.');
};
