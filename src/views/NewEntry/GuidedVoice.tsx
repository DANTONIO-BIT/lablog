import { useState, useEffect, useRef, useCallback } from 'react';
import { useVoice } from '@/modules/voice/useVoice';
import { parseVoiceAdvanced, formatField } from '@/modules/voice/parseVoiceAdvanced';
import { Button } from '@/components/ui/Button';
import { LabText } from '@/components/ui/LabText';
import type { ParsedOCR, Material } from '@/types';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface Props {
  lang: 'es' | 'en';
  onDone: (result: { parsed: ParsedOCR; materials: Material[] }) => void;
  onCancel: () => void;
}

type SectionKey = keyof ParsedOCR | 'materials';
type Phase = 'prompt' | 'listening' | 'confirming' | 'done';

interface Section {
  key: SectionKey;
  prompt: { es: string; en: string };
}

// ─── Section definitions ───────────────────────────────────────────────────────

const SECTIONS: Section[] = [
  { key: 'title',        prompt: { es: 'Di el título del experimento', en: 'Say the experiment title' } },
  { key: 'objective',    prompt: { es: 'Di el objetivo o hipótesis', en: 'Say the objective or hypothesis' } },
  { key: 'procedure',    prompt: { es: 'Describe el procedimiento paso a paso', en: 'Describe the procedure step by step' } },
  { key: 'observations', prompt: { es: 'Di tus observaciones y resultados', en: 'Say your observations and results' } },
  { key: 'materials',    prompt: { es: "Di los materiales uno por uno. Di 'listo' al terminar.", en: "Say materials one by one. Say 'done' to finish." } },
  { key: 'conclusions',  prompt: { es: 'Di tus conclusiones', en: 'Say your conclusions' } },
  { key: 'deviations',   prompt: { es: "Di alguna desviación. Di 'omitir' si no hubo.", en: "Say any deviations. Say 'skip' if none." } },
];

const TOTAL = SECTIONS.length;

const SECTION_LABEL: Record<SectionKey, { es: string; en: string }> = {
  title:        { es: 'Título',         en: 'Title' },
  objective:    { es: 'Objetivo',       en: 'Objective' },
  procedure:    { es: 'Procedimiento',  en: 'Procedure' },
  observations: { es: 'Observaciones', en: 'Observations' },
  materials:    { es: 'Materiales',    en: 'Materials' },
  conclusions:  { es: 'Conclusiones',  en: 'Conclusions' },
  deviations:   { es: 'Desviaciones',  en: 'Deviations' },
};

// Silence delay before auto-advancing (ms)
const AUTO_ADVANCE_MS = 2600;

// ─── TTS ───────────────────────────────────────────────────────────────────────

const ttsSupported = (): boolean => 'speechSynthesis' in window;

const speak = (text: string, lang: 'es' | 'en', onEnd?: () => void): void => {
  if (!ttsSupported()) { onEnd?.(); return; }
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.lang = lang === 'es' ? 'es-ES' : 'en-US';
  utt.rate = 0.92;
  if (onEnd) utt.onend = onEnd;
  window.speechSynthesis.speak(utt);
};

// ─── Voice command detection ───────────────────────────────────────────────────

type VoiceCmd = 'next' | 'skip' | 'back' | 'replay' | null;

const detectCommand = (text: string, lang: 'es' | 'en'): VoiceCmd => {
  // Only check last 4 words to avoid false positives from earlier speech
  const tail = text.trim().split(/\s+/).slice(-4).join(' ').toLowerCase();
  if (lang === 'es') {
    if (/\b(siguiente|continuar|avanzar|listo|hecho)\b/.test(tail)) return 'next';
    if (/\b(omitir|saltar|no\s+hubo)\b/.test(tail)) return 'skip';
    if (/\b(atr[aá]s|anterior|volver)\b/.test(tail)) return 'back';
    if (/\b(repetir|repite)\b/.test(tail)) return 'replay';
  } else {
    if (/\b(next|continue|done|ready)\b/.test(tail)) return 'next';
    if (/\b(skip|none|omit)\b/.test(tail)) return 'skip';
    if (/\b(back|previous)\b/.test(tail)) return 'back';
    if (/\b(repeat|replay)\b/.test(tail)) return 'replay';
  }
  return null;
};

// Strip voice command from end of transcript
const stripCommand = (text: string, lang: 'es' | 'en'): string => {
  const patterns = lang === 'es'
    ? /\s*(siguiente|continuar|avanzar|listo|hecho|omitir|saltar|no\s+hubo|atr[aá]s|anterior|volver|repetir|repite)\s*$/i
    : /\s*(next|continue|done|ready|skip|none|omit|back|previous|repeat|replay)\s*$/i;
  return text.replace(patterns, '').trim();
};

// ─── Material extraction ───────────────────────────────────────────────────────

const extractMaterialRow = (transcript: string): Material => {
  const result = parseVoiceAdvanced(transcript);
  if (result.materials.length > 0) return result.materials[0];
  return { name: transcript.trim(), qty: '', lot: '', exp: '', supplier: '' };
};

// ─── Circular countdown SVG ────────────────────────────────────────────────────

const CountdownRing = ({ progress, size = 36 }: { progress: number; size?: number }) => {
  const r = (size - 4) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - progress / 100);
  return (
    <svg width={size} height={size} className="rotate-[-90deg] flex-shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={3} />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="var(--primary)" strokeWidth={3}
        strokeDasharray={circ}
        strokeDashoffset={dashOffset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 80ms linear' }}
      />
    </svg>
  );
};

// ─── Component ────────────────────────────────────────────────────────────────

export const GuidedVoice = ({ lang, onDone, onCancel }: Props) => {
  const [sectionIndex, setSectionIndex] = useState(0);
  const [collected, setCollected] = useState<Partial<Record<keyof ParsedOCR, string>>>({});
  const [materialRows, setMaterialRows] = useState<Material[]>([]);
  const [phase, setPhase] = useState<Phase>('prompt');
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [silenceProgress, setSilenceProgress] = useState<number | null>(null);

  const voice = useVoice(lang);

  const sectionIndexRef = useRef(sectionIndex);
  const phaseRef        = useRef(phase);
  const autoAdvanceRef  = useRef(autoAdvance);
  const prevTranscriptRef = useRef('');
  const silenceIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const silenceStartRef = useRef(0);
  const transcriptRef   = useRef(voice.transcript);

  useEffect(() => { sectionIndexRef.current = sectionIndex; }, [sectionIndex]);
  useEffect(() => { phaseRef.current = phase; }, [phase]);
  useEffect(() => { autoAdvanceRef.current = autoAdvance; }, [autoAdvance]);
  useEffect(() => { transcriptRef.current = voice.transcript; }, [voice.transcript]);

  const currentSection    = SECTIONS[sectionIndex] ?? null;
  const isMaterialsSection = currentSection?.key === 'materials';

  // ── Silence timer helpers ──────────────────────────────────────────────────

  const clearSilenceTimer = useCallback(() => {
    if (silenceIntervalRef.current) clearInterval(silenceIntervalRef.current);
    silenceIntervalRef.current = null;
    setSilenceProgress(null);
  }, []);

  // ── Confirm + advance ──────────────────────────────────────────────────────

  const advanceSection = useCallback((fromIdx?: number) => {
    clearSilenceTimer();
    voice.stop();
    if (ttsSupported()) window.speechSynthesis.cancel();
    const idx = fromIdx ?? sectionIndexRef.current;
    const nextIdx = idx + 1;
    if (nextIdx >= TOTAL) {
      setPhase('done');
      setSectionIndex(nextIdx);
    } else {
      const transText = lang === 'es' ? 'Siguiente' : 'Next';
      speak(transText, lang, () => setSectionIndex(nextIdx));
    }
  }, [lang, voice, clearSilenceTimer]);

  const confirmSection = useCallback(() => {
    clearSilenceTimer();
    if (isMaterialsSection) { advanceSection(); return; }

    const raw = transcriptRef.current.trim();
    const section = SECTIONS[sectionIndexRef.current];
    if (!section) return;

    const isSkip = lang === 'es'
      ? /^(omitir|saltar|no\s+hubo)$/i.test(raw)
      : /^(skip|none|omit)$/i.test(raw);

    if (!isSkip && raw) {
      const cleaned = stripCommand(raw, lang);
      const formatted = formatField(section.key as keyof ParsedOCR, cleaned);
      setCollected(prev => ({ ...prev, [section.key]: formatted }));
    }
    advanceSection();
  }, [lang, isMaterialsSection, advanceSection, clearSilenceTimer]);

  const goBack = useCallback(() => {
    clearSilenceTimer();
    if (sectionIndexRef.current === 0) return;
    voice.stop();
    if (ttsSupported()) window.speechSynthesis.cancel();
    setSectionIndex(prev => prev - 1);
  }, [voice, clearSilenceTimer]);

  // ── TTS prompt ─────────────────────────────────────────────────────────────

  const speakPrompt = useCallback((idx: number) => {
    const section = SECTIONS[idx];
    if (!section) return;
    setPhase('prompt');
    setSilenceProgress(null);
    speak(section.prompt[lang], lang, () => {
      setPhase('listening');
      voice.reset();
      prevTranscriptRef.current = '';
    });
  }, [lang, voice]);

  // On mount and section change
  useEffect(() => {
    if (phase === 'done') return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    speakPrompt(sectionIndex);
    return () => {
      voice.stop();
      if (ttsSupported()) window.speechSynthesis.cancel();
      clearSilenceTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionIndex]);

  // Cleanup on unmount
  useEffect(() => () => {
    voice.stop();
    if (ttsSupported()) window.speechSynthesis.cancel();
    clearSilenceTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Materials incremental detection ───────────────────────────────────────

  useEffect(() => {
    if (!isMaterialsSection || phase !== 'listening') return;
    const newText = voice.transcript.slice(prevTranscriptRef.current.length).trim();
    if (!newText || newText === prevTranscriptRef.current) return;

    if (/\b(listo|done)\b/i.test(newText)) {
      prevTranscriptRef.current = voice.transcript;
      advanceSection();
      return;
    }
    const row = extractMaterialRow(newText);
    if (row.name) setMaterialRows(prev => [...prev, row]);
    prevTranscriptRef.current = voice.transcript;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice.transcript]);

  // ── Auto-advance on silence ────────────────────────────────────────────────

  useEffect(() => {
    if (phase !== 'listening' || isMaterialsSection) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      clearSilenceTimer();
      return;
    }

    // Any new speech: reset silence timer
    clearSilenceTimer();

    const hasContent = voice.transcript.trim().length > 0;
    const speechPaused = hasContent && !voice.interimTranscript;

    if (speechPaused && autoAdvanceRef.current) {
      // Start countdown to auto-advance
      silenceStartRef.current = Date.now();
      silenceIntervalRef.current = setInterval(() => {
        const elapsed = Date.now() - silenceStartRef.current;
        const progress = Math.min(100, (elapsed / AUTO_ADVANCE_MS) * 100);
        setSilenceProgress(progress);
        if (elapsed >= AUTO_ADVANCE_MS) {
          clearInterval(silenceIntervalRef.current!);
          silenceIntervalRef.current = null;
          setSilenceProgress(null);
          confirmSection();
        }
      }, 80);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice.transcript, voice.interimTranscript, phase, isMaterialsSection]);

  // ── Real-time voice command detection ────────────────────────────────────

  useEffect(() => {
    if (phase !== 'listening') return;
    // Only check interim to catch commands as user speaks them
    const combined = voice.interimTranscript.toLowerCase();
    if (!combined) return;

    const cmd = detectCommand(combined, lang);
    if (!cmd) return;

    // Voice command detected — act immediately; setState inside effect is intentional here
    /* eslint-disable react-hooks/set-state-in-effect */
    switch (cmd) {
      case 'next':   confirmSection(); break;
      case 'skip':   advanceSection(); break;
      case 'back':   goBack(); break;
      case 'replay':
        voice.stop();
        speakPrompt(sectionIndexRef.current);
        break;
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice.interimTranscript]);

  // ── Summary screen ────────────────────────────────────────────────────────

  if (phase === 'done' || sectionIndex >= TOTAL) {
    const parsed: ParsedOCR = {
      title:        collected.title        ?? '',
      objective:    collected.objective    ?? '',
      procedure:    collected.procedure    ?? '',
      observations: collected.observations ?? '',
      conclusions:  collected.conclusions  ?? '',
      deviations:   collected.deviations   ?? '',
    };

    const summaryFields: Array<{ key: keyof ParsedOCR; label: string }> = [
      { key: 'title',        label: SECTION_LABEL.title[lang] },
      { key: 'objective',    label: SECTION_LABEL.objective[lang] },
      { key: 'procedure',    label: SECTION_LABEL.procedure[lang] },
      { key: 'observations', label: SECTION_LABEL.observations[lang] },
      { key: 'conclusions',  label: SECTION_LABEL.conclusions[lang] },
      { key: 'deviations',   label: SECTION_LABEL.deviations[lang] },
    ];

    const hasContent = summaryFields.some(({ key }) => parsed[key]) || materialRows.length > 0;

    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-tx1">
            {lang === 'es' ? 'Resumen de dictado' : 'Dictation summary'}
          </span>
          <span className="text-[10px] text-success bg-success-light font-bold px-1.5 py-0.5 rounded">
            {lang === 'es' ? '✓ Completado' : '✓ Complete'}
          </span>
        </div>

        <div className="space-y-2">
          {summaryFields.map(({ key, label }) => {
            const value = parsed[key];
            if (!value) return null;
            return (
              <div key={key} className="border border-border rounded-card px-3 py-2 bg-surface">
                <div className="text-[9px] font-bold uppercase tracking-[.08em] text-tx3 mb-1">{label}</div>
                <div className="max-h-[80px] overflow-hidden relative">
                  <LabText text={value.slice(0, 300)} variant={key === 'procedure' ? 'timeline' : 'default'} />
                  {value.length > 100 && (
                    <div className="absolute bottom-0 left-0 right-0 h-5 bg-gradient-to-t from-white to-transparent pointer-events-none" />
                  )}
                </div>
              </div>
            );
          })}

          {materialRows.length > 0 && (
            <div className="border border-border rounded-card px-3 py-2 bg-surface">
              <div className="text-[9px] font-bold uppercase tracking-[.08em] text-tx3 mb-0.5">
                {SECTION_LABEL.materials[lang]}
              </div>
              <ul className="space-y-0.5">
                {materialRows.map((m, i) => (
                  <li key={i} className="text-[12px] text-tx2">
                    {m.name}{m.qty ? ` (${m.qty})` : ''}{m.lot ? ` · Lote: ${m.lot}` : ''}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!hasContent && (
            <p className="text-sm text-tx3 italic text-center py-4">
              {lang === 'es' ? 'No se capturó contenido' : 'No content was captured'}
            </p>
          )}
        </div>

        <div className="flex gap-2 pt-1">
          <Button full onClick={() => { setPhase('prompt'); setSectionIndex(0); setCollected({}); setMaterialRows([]); }}>
            {lang === 'es' ? '↺ Repetir dictado' : '↺ Redo dictation'}
          </Button>
          <Button variant="primary" full disabled={!hasContent} onClick={() => onDone({ parsed, materials: materialRows })}>
            {lang === 'es' ? 'Usar estos datos →' : 'Use this data →'}
          </Button>
        </div>
      </div>
    );
  }

  // ── Main guided UI ────────────────────────────────────────────────────────

  const sectionLabel = currentSection ? SECTION_LABEL[currentSection.key][lang] : '';
  const hasTranscript = voice.transcript.trim().length > 0;

  return (
    <div className="space-y-3">
      {/* Header: progress + auto-advance toggle */}
      <div className="flex items-center justify-between">
        {/* Progress dots */}
        <div className="flex items-center gap-1.5">
          {SECTIONS.map((s, i) => (
            <span
              key={s.key}
              className={`rounded-full transition-all duration-200 ${
                i < sectionIndex
                  ? 'w-2 h-2 bg-primary'
                  : i === sectionIndex
                  ? 'w-2.5 h-2.5 bg-primary ring-2 ring-primary/30'
                  : 'w-2 h-2 bg-border'
              }`}
            />
          ))}
          <span className="ml-1.5 text-[10px] text-tx3 font-mono">
            {Math.min(sectionIndex + 1, TOTAL)}/{TOTAL}
          </span>
        </div>

        {/* Auto-advance toggle */}
        <button
          onClick={() => setAutoAdvance(p => !p)}
          className={`flex items-center gap-1.5 text-[10px] font-bold px-2 py-1 rounded transition-colors ${
            autoAdvance
              ? 'bg-primary-light text-primary'
              : 'bg-surface border border-border text-tx3'
          }`}
          title={lang === 'es' ? 'Auto-avance por silencio' : 'Auto-advance on silence'}
        >
          <span>{autoAdvance ? '⏱' : '⏸'}</span>
          <span>{lang === 'es' ? 'Auto' : 'Auto'}</span>
        </button>
      </div>

      {/* Current section prompt */}
      <div className="border border-primary/30 rounded-card p-3 bg-primary/5">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-bold uppercase tracking-[.08em] text-primary">
            {sectionLabel}
          </span>
          {phase === 'prompt' && (
            <span className="text-[10px] text-primary animate-pulse">
              {lang === 'es' ? '▶ reproduciendo…' : '▶ playing…'}
            </span>
          )}
        </div>
        <p className="text-[13px] text-tx1 leading-relaxed">{currentSection?.prompt[lang]}</p>
      </div>

      {/* Listening status + silence ring */}
      <div className="flex items-center gap-2.5">
        <div className={`w-3 h-3 rounded-full flex-shrink-0 transition-colors ${
          voice.listening ? 'bg-error animate-pulse' : 'bg-border'
        }`} />
        <span className="text-sm font-semibold text-tx1 flex-1">
          {phase === 'prompt'
            ? (lang === 'es' ? 'Preparando…' : 'Preparing…')
            : voice.listening
              ? silenceProgress !== null
                ? (lang === 'es' ? 'Silencio detectado — avanzando…' : 'Silence detected — advancing…')
                : (lang === 'es' ? 'Escuchando…' : 'Listening…')
              : (lang === 'es' ? 'En pausa' : 'Paused')}
        </span>

        {/* Silence countdown ring */}
        {silenceProgress !== null && (
          <CountdownRing progress={silenceProgress} />
        )}

        {/* Manual pause/resume */}
        {phase === 'listening' && (
          <button
            onClick={() => {
              clearSilenceTimer();
              if (voice.listening) { voice.stop(); } else { voice.start(); }
            }}
            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors ${
              voice.listening
                ? 'bg-error/12 text-error border border-error/25 hover:bg-error/20'
                : 'bg-primary/12 text-primary border border-primary/25 hover:bg-primary/20'
            }`}
          >
            {voice.listening
              ? (lang === 'es' ? 'Pausar' : 'Pause')
              : (lang === 'es' ? 'Reanudar' : 'Resume')}
          </button>
        )}
      </div>

      {/* Live transcript */}
      <div className="bg-surface border border-border rounded-sm p-3 min-h-[72px] text-[13px] text-tx1 leading-relaxed">
        {hasTranscript || voice.interimTranscript ? (
          <>
            <span>{voice.transcript}</span>
            <span className="text-tx3 italic">{voice.interimTranscript}</span>
          </>
        ) : (
          <span className="text-tx3 italic">
            {lang === 'es' ? 'El texto aparecerá aquí…' : 'Text will appear here…'}
          </span>
        )}
      </div>

      {/* Voice commands hint */}
      <div className="px-2 py-1.5 bg-bg rounded-sm text-[10px] text-tx3 leading-relaxed">
        {lang === 'es'
          ? 'Comandos de voz: "siguiente" · "omitir" · "atrás" · "repetir"'
          : 'Voice commands: "next" · "skip" · "back" · "repeat"'}
      </div>

      {/* Materials accumulated rows */}
      {isMaterialsSection && materialRows.length > 0 && (
        <div className="border border-border rounded-card overflow-hidden">
          <div className="px-3 py-1.5 bg-surface border-b border-border">
            <span className="text-[10px] font-bold uppercase tracking-[.08em] text-tx3">
              {lang === 'es' ? 'Materiales capturados' : 'Captured materials'}
            </span>
          </div>
          <ul className="divide-y divide-border">
            {materialRows.map((m, i) => (
              <li key={i} className="px-3 py-1.5 text-[12px] text-tx1">
                <span className="font-medium">{m.name}</span>
                {m.qty && <span className="text-tx3"> ({m.qty})</span>}
                {m.lot && <span className="text-tx3"> Lote: {m.lot}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Navigation buttons */}
      <div className="grid grid-cols-4 gap-1.5">
        <Button size="sm" disabled={sectionIndex === 0} onClick={goBack}>
          {lang === 'es' ? '← Ant.' : '← Back'}
        </Button>
        <Button size="sm" onClick={() => { clearSilenceTimer(); voice.stop(); speakPrompt(sectionIndexRef.current); }}>
          {lang === 'es' ? 'Repetir' : 'Replay'}
        </Button>
        <Button size="sm" onClick={() => { clearSilenceTimer(); advanceSection(); }}>
          {lang === 'es' ? 'Omitir' : 'Skip'}
        </Button>
        <Button
          size="sm" variant="primary"
          disabled={!hasTranscript && !isMaterialsSection}
          onClick={confirmSection}
        >
          {lang === 'es' ? 'Confirmar' : 'Confirm'}
        </Button>
      </div>

      <Button full onClick={() => { clearSilenceTimer(); onCancel(); }}>
        {lang === 'es' ? 'Cancelar modo guiado' : 'Cancel guided mode'}
      </Button>
    </div>
  );
};
