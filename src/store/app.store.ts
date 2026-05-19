import { create } from 'zustand';
import type { UserProfile, Lang, EntryDraft, ParsedOCR } from '@/types';
import { setLang } from '@/i18n';

interface Toast {
  id: number;
  msg: string;
  type: 'ok' | 'err' | 'info';
}

interface AppStore {
  user: UserProfile | null;
  lang: Lang;
  activeProjectId: number | null;
  draft: EntryDraft | null;
  ocrText: string;
  parsedOCR: ParsedOCR | null;
  ocrImage: string | null;
  wizardStep: number;
  toasts: Toast[];

  setUser: (u: UserProfile | null) => void;
  setLang: (l: Lang) => void;
  setActiveProject: (id: number | null) => void;
  setDraft: (d: EntryDraft | null) => void;
  updateDraft: (patch: Partial<EntryDraft>) => void;
  setOCR: (text: string, parsed: ParsedOCR | null, img?: string | null) => void;
  clearOCR: () => void;
  setStep: (s: number) => void;
  toast: (msg: string, type?: Toast['type']) => void;
  dismissToast: (id: number) => void;
}

export const useAppStore = create<AppStore>((set, get) => ({
  user: null,
  lang: 'es',
  activeProjectId: null,
  draft: null,
  ocrText: '',
  parsedOCR: null,
  ocrImage: null,
  wizardStep: 0,
  toasts: [],

  setUser: (u) => set({ user: u }),

  setLang: (l) => {
    setLang(l);
    set({ lang: l });
    localStorage.setItem('ll_lang', l);
  },

  setActiveProject: (id) => set({ activeProjectId: id }),

  setDraft: (d) => set({ draft: d, wizardStep: 0 }),

  updateDraft: (patch) => {
    const { draft } = get();
    if (!draft) return;
    set({ draft: { ...draft, ...patch } });
  },

  setOCR: (text, parsed, img) => set({
    ocrText: text,
    parsedOCR: parsed,
    ocrImage: img !== undefined ? img : get().ocrImage,
  }),

  clearOCR: () => set({ ocrText: '', parsedOCR: null, ocrImage: null }),

  setStep: (s) => set({ wizardStep: s }),

  toast: (msg, type = 'ok') => {
    const id = Date.now();
    set(s => ({ toasts: [...s.toasts, { id, msg, type }] }));
    setTimeout(() => get().dismissToast(id), 2800);
  },

  dismissToast: (id) => set(s => ({ toasts: s.toasts.filter(t => t.id !== id) })),
}));
