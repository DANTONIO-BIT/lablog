import { useState, useRef, useCallback, useEffect } from 'react';

// Resolve cross-browser SpeechRecognition
const getSR = (): typeof SpeechRecognition | null => {
  if (typeof window === 'undefined') return null;
  return (
    window.SpeechRecognition ??
    (window as unknown as { webkitSpeechRecognition?: typeof SpeechRecognition }).webkitSpeechRecognition ??
    null
  );
};

export const isSpeechSupported = (): boolean => !!getSR();

export interface UseVoiceReturn {
  supported: boolean;
  listening: boolean;
  transcript: string;
  interimTranscript: string;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

export const useVoice = (lang: 'es' | 'en'): UseVoiceReturn => {
  const [listening, setListening]         = useState(false);
  const [transcript, setTranscript]       = useState('');
  const [interim, setInterim]             = useState('');

  const srRef         = useRef<SpeechRecognition | null>(null);
  const finalRef      = useRef('');
  const listeningRef  = useRef(false);       // sync ref for onend restart logic

  const SR = getSR();

  const start = useCallback(() => {
    if (!SR) return;

    finalRef.current = '';
    setTranscript('');
    setInterim('');

    const sr = new SR();
    sr.lang            = lang === 'es' ? 'es-ES' : 'en-US';
    sr.continuous      = true;
    sr.interimResults  = true;
    sr.maxAlternatives = 1;

    sr.onresult = (e: SpeechRecognitionEvent) => {
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const text = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          finalRef.current += text + ' ';
        } else {
          interimText += text;
        }
      }
      setTranscript(finalRef.current);
      setInterim(interimText);
    };

    // Chrome stops automatically after silence — restart if still listening
    sr.onend = () => {
      if (listeningRef.current) {
        try { sr.start(); } catch { /* already restarting */ }
      } else {
        setListening(false);
        setInterim('');
      }
    };

    sr.onerror = (e: SpeechRecognitionErrorEvent) => {
      // 'no-speech' is normal silence, don't treat as error
      if (e.error !== 'no-speech') {
        console.error('[Voice]', e.error);
        listeningRef.current = false;
        setListening(false);
        setInterim('');
      }
    };

    sr.start();
    srRef.current     = sr;
    listeningRef.current = true;
    setListening(true);
  }, [SR, lang]);

  const stop = useCallback(() => {
    listeningRef.current = false;
    srRef.current?.stop();
    setListening(false);
    setInterim('');
  }, []);

  const reset = useCallback(() => {
    finalRef.current = '';
    setTranscript('');
    setInterim('');
  }, []);

  // Cleanup on unmount
  useEffect(() => () => {
    listeningRef.current = false;
    srRef.current?.stop();
  }, []);

  return {
    supported: !!SR,
    listening,
    transcript,
    interimTranscript: interim,
    start,
    stop,
    reset,
  };
};
