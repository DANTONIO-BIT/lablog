import { useState, useRef } from 'react';
import { useAppStore } from '@/store/app.store';
import { parseVoiceAdvanced } from '@/modules/voice/parseVoiceAdvanced';
import { parseOCR } from '@/modules/ocr/useOCR';
import { useVoice } from '@/modules/voice/useVoice';
import { t } from '@/i18n';
import { Button } from '@/components/ui/Button';
import { LabText } from '@/components/ui/LabText';
import { GuidedVoice } from './GuidedVoice';
import type { ParsedOCR } from '@/types';

interface Props { onNext: () => void; onSkip: () => void }

type Tab = 'voice' | 'text' | 'image';

// ─── Section colors (shared palette) ─────────────────────────────────────────

const SECTIONS: Array<{ key: keyof ParsedOCR; color: string; es: string; en: string }> = [
  { key: 'title',        color: '#534AB7', es: 'Título',        en: 'Title' },
  { key: 'objective',    color: '#1D9E75', es: 'Objetivo',      en: 'Objective' },
  { key: 'procedure',    color: '#534AB7', es: 'Procedimiento', en: 'Procedure' },
  { key: 'observations', color: '#BA7517', es: 'Observaciones', en: 'Observations' },
  { key: 'conclusions',  color: '#1D9E75', es: 'Conclusiones',  en: 'Conclusions' },
  { key: 'deviations',   color: '#A32D2D', es: 'Desviaciones',  en: 'Deviations' },
];

// ─── Parsed preview ───────────────────────────────────────────────────────────

const ParsedPreview = ({ parsed, lang }: { parsed: ParsedOCR; lang: 'es' | 'en' }) => {
  const filled = SECTIONS.filter(s => parsed[s.key]?.trim());
  if (!filled.length) return null;

  return (
    <div className="space-y-1.5 mt-3">
      <div className="text-[10px] font-bold uppercase tracking-[.1em] text-primary mb-2">
        {lang === 'es' ? 'Estructura detectada' : 'Detected structure'}
      </div>
      {filled.map(({ key, color, es, en }) => (
        <div
          key={key}
          className="pl-3 pr-3 py-2 rounded-r-sm"
          style={{ borderLeft: `3px solid ${color}`, background: 'var(--bg)' }}
        >
          <div
            className="text-[9px] font-bold uppercase tracking-[.08em] mb-1"
            style={{ color }}
          >
            {lang === 'es' ? es : en}
          </div>
          <div className="max-h-[60px] overflow-hidden relative">
            <LabText
              text={parsed[key].slice(0, 300)}
              variant={key === 'procedure' ? 'timeline' : 'default'}
            />
            <div className="absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-[var(--bg)] to-transparent pointer-events-none" />
          </div>
        </div>
      ))}
    </div>
  );
};

// ─── Tab button ───────────────────────────────────────────────────────────────

const TabBtn = ({
  active, onClick, icon, label,
}: { active: boolean; onClick: () => void; icon: string; label: string }) => (
  <button
    onClick={onClick}
    className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-lg text-[11px] font-bold transition-all ${
      active
        ? 'bg-primary text-white shadow-sm'
        : 'bg-surface border border-border text-tx2 hover:border-primary/40 hover:text-primary'
    }`}
  >
    <span className="text-lg leading-none">{icon}</span>
    {label}
  </button>
);

// ─── Main component ───────────────────────────────────────────────────────────

export const StepCapture = ({ onNext, onSkip }: Props) => {
  const { lang, ocrText, parsedOCR, ocrImage, setOCR, updateDraft, toast } =
    useAppStore(s => ({
      lang: s.lang, ocrText: s.ocrText, parsedOCR: s.parsedOCR,
      ocrImage: s.ocrImage, setOCR: s.setOCR, updateDraft: s.updateDraft, toast: s.toast,
    }));

  const [tab, setTab] = useState<Tab>('voice');
  const [guidedMode, setGuidedMode] = useState(false);
  const [freeVoice, setFreeVoice] = useState(false);
  const [writeText, setWriteText] = useState('');
  const imageInputRef = useRef<HTMLInputElement>(null);

  const voice = useVoice(lang);

  const hasContent = !!(ocrText?.trim() || ocrImage);

  // ── Helpers ────────────────────────────────────────────────────────────────

  const buildDisplayText = (parsed: ParsedOCR): string => {
    const parts: string[] = [];
    if (parsed.title)        parts.push(`**${parsed.title}**`);
    if (parsed.objective)    parts.push(`Objetivo:\n${parsed.objective}`);
    if (parsed.procedure)    parts.push(`Procedimiento:\n${parsed.procedure}`);
    if (parsed.observations) parts.push(`Observaciones:\n${parsed.observations}`);
    if (parsed.conclusions)  parts.push(`Conclusiones:\n${parsed.conclusions}`);
    if (parsed.deviations)   parts.push(`Desviaciones:\n${parsed.deviations}`);
    return parts.join('\n\n');
  };

  const applyVoiceResult = (raw: string) => {
    const result = parseVoiceAdvanced(raw);
    setOCR(buildDisplayText(result.parsed), result.parsed, ocrImage ?? null);
    if (result.materials.length > 0) {
      updateDraft({ materials: result.materials });
      toast(
        lang === 'es'
          ? `${result.materials.length} material(es) detectado(s)`
          : `${result.materials.length} material(s) detected`,
        'ok',
      );
    }
  };

  const applyWriteText = () => {
    if (!writeText.trim()) return;
    const parsed = parseOCR(writeText);
    setOCR(writeText, parsed, ocrImage ?? null);
  };

  const attachImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = e => {
      const dataUrl = e.target?.result as string;
      setOCR(ocrText ?? '', parsedOCR ?? null, dataUrl);
      toast(
        lang === 'es' ? 'Imagen adjuntada como evidencia' : 'Image attached as evidence',
        'ok',
      );
    };
    reader.readAsDataURL(file);
  };

  const switchTab = (t: Tab) => {
    setTab(t);
    setFreeVoice(false);
    setGuidedMode(false);
    if (voice.listening) voice.stop();
  };

  // ── Guided voice ───────────────────────────────────────────────────────────

  if (guidedMode) {
    return (
      <GuidedVoice
        lang={lang}
        onDone={result => {
          setOCR(buildDisplayText(result.parsed), result.parsed, ocrImage ?? null);
          if (result.materials.length > 0) {
            updateDraft({ materials: result.materials });
            toast(
              lang === 'es'
                ? `${result.materials.length} material(es) añadido(s)`
                : `${result.materials.length} material(s) added`,
              'ok',
            );
          }
          setGuidedMode(false);
        }}
        onCancel={() => setGuidedMode(false)}
      />
    );
  }

  // ── Free voice ─────────────────────────────────────────────────────────────

  if (freeVoice) {
    return (
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full flex-shrink-0 ${voice.listening ? 'bg-error animate-pulse' : 'bg-border'}`} />
          <span className="text-sm font-semibold text-tx1 flex-1">
            {voice.listening
              ? (lang === 'es' ? 'Escuchando…' : 'Listening…')
              : (lang === 'es' ? 'Pausado' : 'Paused')}
          </span>
          <button
            onClick={() => voice.listening ? voice.stop() : voice.start()}
            className={`px-3 py-1 rounded text-[12px] font-bold transition-colors ${
              voice.listening
                ? 'bg-error/15 text-error border border-error/30 hover:bg-error/25'
                : 'bg-primary/15 text-primary border border-primary/30 hover:bg-primary/25'
            }`}
          >
            {voice.listening
              ? (lang === 'es' ? 'Pausar' : 'Pause')
              : (lang === 'es' ? 'Reanudar' : 'Resume')}
          </button>
        </div>

        {/* Hint */}
        <p className="text-[11px] text-tx3 leading-relaxed">
          {lang === 'es'
            ? 'Di "Objetivo: ..." o "Procedimiento: primero... luego... después..." para distribuir en secciones.'
            : 'Say "Objective: ..." or "Procedure: first... then... after..." to distribute into sections.'}
        </p>

        {/* Live transcript */}
        <div className="bg-surface border border-border rounded-sm p-3 min-h-[100px] text-[13px] text-tx1 leading-relaxed">
          {voice.transcript || voice.interimTranscript ? (
            <>
              <span>{voice.transcript}</span>
              <span className="text-tx3 italic">{voice.interimTranscript}</span>
            </>
          ) : (
            <span className="text-tx3 italic">
              {lang === 'es' ? 'Habla ahora…' : 'Speak now…'}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button full onClick={() => {
            voice.stop();
            voice.reset();
            setFreeVoice(false);
          }}>
            {lang === 'es' ? 'Cancelar' : 'Cancel'}
          </Button>
          <Button
            variant="primary" full
            disabled={!voice.transcript.trim()}
            onClick={() => {
              voice.stop();
              applyVoiceResult(voice.transcript);
              setFreeVoice(false);
            }}
          >
            {lang === 'es' ? 'Aplicar →' : 'Apply →'}
          </Button>
        </div>
      </div>
    );
  }

  // ── Main UI ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-3">

      {/* Tab bar */}
      <div className="flex gap-2">
        <TabBtn
          active={tab === 'voice'} onClick={() => switchTab('voice')}
          icon="🎙"
          label={lang === 'es' ? 'Voz' : 'Voice'}
        />
        <TabBtn
          active={tab === 'text'} onClick={() => switchTab('text')}
          icon="⌨"
          label={lang === 'es' ? 'Texto' : 'Text'}
        />
        <TabBtn
          active={tab === 'image'} onClick={() => switchTab('image')}
          icon="📎"
          label={lang === 'es' ? 'Imagen' : 'Image'}
        />
      </div>

      {/* ── VOZ ─────────────────────────────────────────────────────────── */}
      {tab === 'voice' && (
        <div className="space-y-2">
          {/* Primary: Guided */}
          <button
            onClick={() => {
              if (!voice.supported) { toast(t('voiceunsup'), 'err'); return; }
              setGuidedMode(true);
            }}
            className="w-full flex items-center gap-4 p-4 bg-primary/8 border-2 border-primary/30 rounded-card hover:border-primary hover:bg-primary/12 transition-all text-left"
          >
            <span className="text-3xl flex-shrink-0">🧭</span>
            <div>
              <div className="font-bold text-[14px] text-tx1">
                {lang === 'es' ? 'Dictado guiado' : 'Guided dictation'}
              </div>
              <div className="text-[11px] text-tx3 mt-0.5">
                {lang === 'es'
                  ? 'La app te guía sección por sección. Recomendado.'
                  : 'App guides you section by section. Recommended.'}
              </div>
            </div>
            <span className="ml-auto text-primary text-lg">›</span>
          </button>

          {/* Secondary: Free */}
          <button
            onClick={() => {
              if (!voice.supported) { toast(t('voiceunsup'), 'err'); return; }
              setFreeVoice(true);
              voice.reset();
              voice.start();
            }}
            className="w-full flex items-center gap-4 p-3.5 bg-surface border border-border rounded-card hover:border-primary/40 hover:bg-primary/3 transition-all text-left"
          >
            <span className="text-2xl flex-shrink-0">🎙</span>
            <div>
              <div className="font-semibold text-[13px] text-tx1">
                {lang === 'es' ? 'Dictado libre' : 'Free dictation'}
              </div>
              <div className="text-[11px] text-tx3 mt-0.5">
                {lang === 'es'
                  ? 'Habla libremente, la app detecta las secciones.'
                  : 'Speak freely, app detects sections.'}
              </div>
            </div>
            <span className="ml-auto text-tx3 text-lg">›</span>
          </button>

          {/* Result preview if content exists */}
          {parsedOCR && <ParsedPreview parsed={parsedOCR} lang={lang} />}
        </div>
      )}

      {/* ── TEXTO ────────────────────────────────────────────────────────── */}
      {tab === 'text' && (
        <div className="space-y-2">
          <p className="text-[11px] text-tx3">
            {lang === 'es'
              ? 'Escribe tus notas. Usa "Objetivo:", "Procedimiento:", etc. para estructurar, o escribe libremente.'
              : 'Write your notes. Use "Objective:", "Procedure:", etc. to structure, or write freely.'}
          </p>
          <textarea
            className="w-full px-3 py-2.5 border border-border rounded-sm text-[13px] bg-surface text-tx1 focus:outline-none focus:border-primary transition-colors resize-y leading-relaxed"
            rows={7}
            placeholder={
              lang === 'es'
                ? 'Objetivo: determinar la concentración de NaOH...\nProcedimiento: 1. Preparar solución... 2. Titular...\nObservaciones: pH final = 7.2'
                : 'Objective: determine NaOH concentration...\nProcedure: 1. Prepare solution... 2. Titrate...\nObservations: final pH = 7.2'
            }
            value={writeText}
            onChange={e => setWriteText(e.target.value)}
          />
          <Button
            variant="primary" full
            disabled={!writeText.trim()}
            onClick={applyWriteText}
          >
            {lang === 'es' ? 'Estructurar y continuar →' : 'Structure and continue →'}
          </Button>

          {parsedOCR && <ParsedPreview parsed={parsedOCR} lang={lang} />}
        </div>
      )}

      {/* ── IMAGEN ───────────────────────────────────────────────────────── */}
      {tab === 'image' && (
        <div className="space-y-3">
          <div className="text-[11px] text-tx3 leading-relaxed">
            {lang === 'es'
              ? 'Adjunta una foto como evidencia visual del experimento. Se incluirá en el PDF auditado.'
              : 'Attach a photo as visual evidence of the experiment. It will be included in the audit PDF.'}
          </div>

          {/* Image preview or drop area */}
          {ocrImage ? (
            <div className="relative">
              <img
                src={ocrImage}
                alt="evidence"
                className="w-full max-h-56 object-contain rounded-card border border-border bg-surface"
              />
              <button
                onClick={() => setOCR(ocrText ?? '', parsedOCR ?? null, null)}
                className="absolute top-2 right-2 w-6 h-6 rounded-full bg-error text-white text-[12px] font-bold flex items-center justify-center hover:bg-error/80 transition-colors"
                title={lang === 'es' ? 'Eliminar imagen' : 'Remove image'}
              >
                ×
              </button>
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-success font-medium">
                <span>✓</span>
                <span>{lang === 'es' ? 'Imagen adjuntada como evidencia' : 'Image attached as evidence'}</span>
              </div>
            </div>
          ) : (
            <button
              onClick={() => imageInputRef.current?.click()}
              className="w-full border-2 border-dashed border-border hover:border-primary/50 rounded-card p-8 flex flex-col items-center gap-2 transition-colors bg-surface hover:bg-primary/3"
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault();
                const file = e.dataTransfer.files[0];
                if (file?.type.startsWith('image/')) attachImage(file);
              }}
            >
              <span className="text-4xl">📷</span>
              <span className="text-[13px] font-semibold text-tx2">
                {lang === 'es' ? 'Toca para adjuntar foto' : 'Tap to attach photo'}
              </span>
              <span className="text-[11px] text-tx3">
                {lang === 'es' ? 'o arrastra aquí' : 'or drag here'}
              </span>
            </button>
          )}

          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={e => {
              const file = e.target.files?.[0];
              if (file) attachImage(file);
              e.target.value = '';
            }}
          />
        </div>
      )}

      {/* ── Footer actions ────────────────────────────────────────────────── */}
      <div className="flex gap-2 pt-1">
        <Button full onClick={onSkip}>
          {lang === 'es' ? 'Saltar' : 'Skip'}
        </Button>
        {hasContent && (
          <Button variant="primary" full onClick={onNext}>
            {lang === 'es' ? 'Continuar →' : 'Continue →'}
          </Button>
        )}
      </div>
    </div>
  );
};
