import type { ParsedOCR } from '@/types';

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

export const VLM_MODELS = [
  { id: 'google/gemini-flash-1.5',      label: 'Gemini Flash 1.5',     cost: '~$0.001/img' },
  { id: 'google/gemini-pro-1.5',        label: 'Gemini Pro 1.5',       cost: '~$0.004/img' },
  { id: 'openai/gpt-4o-mini',           label: 'GPT-4o mini',          cost: '~$0.002/img' },
  { id: 'openai/gpt-4o',                label: 'GPT-4o',               cost: '~$0.008/img' },
  { id: 'anthropic/claude-3.5-haiku',   label: 'Claude 3.5 Haiku',     cost: '~$0.003/img' },
  { id: 'anthropic/claude-3.5-sonnet',  label: 'Claude 3.5 Sonnet',    cost: '~$0.005/img' },
] as const;

export const DEFAULT_VLM_MODEL = VLM_MODELS[0].id;

const OCR_PROMPT = `You are an OCR engine specialized in scientific laboratory notebooks.
Carefully read all handwritten text in the image.
Return ONLY a valid JSON object with exactly these keys — nothing else before or after:
{"title":"","objective":"","procedure":"","observations":"","conclusions":"","deviations":""}
Rules:
- Text may be Spanish or English — preserve the original language
- Include ALL readable text, even if you are uncertain
- Preserve numbers, units, formulas, and chemical symbols exactly
- If a section has no content, use an empty string ""
- Do not invent or add any content not visible in the image`;

const parseVLMResponse = (content: string): { text: string; parsed: ParsedOCR } => {
  let json: Record<string, string> = {};

  try {
    json = JSON.parse(content);
  } catch {
    const block = content.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (block) {
      try { json = JSON.parse(block[1]); } catch { /* empty */ }
    }
    if (!Object.keys(json).length) {
      const obj = content.match(/\{[\s\S]*\}/);
      if (obj) {
        try { json = JSON.parse(obj[0]); } catch { /* empty */ }
      }
    }
  }

  const parsed: ParsedOCR = {
    title:        String(json.title        ?? ''),
    objective:    String(json.objective    ?? ''),
    procedure:    String(json.procedure    ?? ''),
    observations: String(json.observations ?? ''),
    conclusions:  String(json.conclusions  ?? ''),
    deviations:   String(json.deviations   ?? ''),
  };

  const parts: string[] = [];
  if (parsed.title)        parts.push(parsed.title);
  if (parsed.objective)    parts.push(`Objetivo:\n${parsed.objective}`);
  if (parsed.procedure)    parts.push(`Procedimiento:\n${parsed.procedure}`);
  if (parsed.observations) parts.push(`Observaciones:\n${parsed.observations}`);
  if (parsed.conclusions)  parts.push(`Conclusiones:\n${parsed.conclusions}`);
  if (parsed.deviations)   parts.push(`Desviaciones:\n${parsed.deviations}`);

  return { text: parts.join('\n\n'), parsed };
};

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error('FileReader failed'));
    reader.readAsDataURL(file);
  });

export const recognizeWithVLM = async (
  file: File,
  apiKey: string,
  model: string = DEFAULT_VLM_MODEL,
  onStatus?: (msg: string, progress: number) => void,
): Promise<{ text: string; parsed: ParsedOCR }> => {
  onStatus?.('Leyendo imagen…', 10);
  const dataUrl = await fileToDataUrl(file);

  onStatus?.('Enviando a OpenRouter…', 25);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60_000);

  // Claude models don't support response_format — others do
  const supportsJsonFormat = !model.includes('anthropic') && !model.includes('claude');

  let resp: Response;
  try {
    resp = await fetch(OPENROUTER_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://lablog.app',
        'X-Title': 'LabLog OCR',
      },
      body: JSON.stringify({
        model,
        ...(supportsJsonFormat ? { response_format: { type: 'json_object' } } : {}),
        messages: [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: dataUrl } },
            { type: 'text', text: OCR_PROMPT },
          ],
        }],
      }),
    });
  } finally {
    clearTimeout(timer);
  }

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: { message: resp.statusText } })) as
      { error?: { message?: string } };
    throw new Error(`OpenRouter ${resp.status}: ${err.error?.message ?? resp.statusText}`);
  }

  onStatus?.('Procesando respuesta…', 88);
  const data = await resp.json() as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content ?? '';
  if (!content) throw new Error('OpenRouter devolvió respuesta vacía');

  onStatus?.('Reconocimiento completo', 100);
  return parseVLMResponse(content);
};
