import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app.store';
import { saveUser } from '@/db/queries/settings';
import { getSetting, saveSetting } from '@/db/queries/settings';
import { exportAll, importAll, clearAll } from '@/db/queries/entries';
import { checkOllama, listVisionModels, selectBestModel } from '@/modules/ocr/ollama';
import { VLM_MODELS, DEFAULT_VLM_MODEL } from '@/modules/ocr/vlm';
import { t } from '@/i18n';
import { Shell } from '@/components/Shell';
import { Button } from '@/components/ui/Button';
import { SectionLabel } from '@/components/ui/Card';
import type { Norm, Lang, OCRPreference } from '@/types';

const lb = 'block text-[11px] font-semibold text-tx2 uppercase tracking-[.04em] mb-1';
const il = 'w-full px-2.5 py-2 border border-border rounded-sm text-sm bg-surface text-tx1 focus:outline-none focus:border-primary transition-colors';
const sl = `${il} cursor-pointer`;

const OLLAMA_CMD = 'OLLAMA_ORIGINS="*" ollama serve';

export const Settings = () => {
  const navigate = useNavigate();
  const { user, lang, setUser, setLang, toast } = useAppStore(s => ({
    user: s.user, lang: s.lang, setUser: s.setUser, setLang: s.setLang, toast: s.toast,
  }));

  // Profile state
  const [name, setName] = useState(user?.name ?? '');
  const [title, setTitle] = useState(user?.title ?? '');
  const [institution, setInstitution] = useState(user?.institution ?? '');
  const [norms, setNorms] = useState<Norm[]>(user?.norms ?? ['GLP']);
  const [curLang, setCurLang] = useState<Lang>(lang);
  const [saving, setSaving] = useState(false);

  // OCR settings state
  const [ocrPref, setOcrPref] = useState<OCRPreference>('auto');
  const [orKey, setOrKey] = useState('');
  const [orModel, setOrModel] = useState<string>(DEFAULT_VLM_MODEL);
  const [ollamaModel, setOllamaModel] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState<'idle' | 'checking' | 'ok' | 'none'>('idle');
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [savingOcr, setSavingOcr] = useState(false);
  const [copied, setCopied] = useState(false);

  // Data state
  const [clearing, setClearing] = useState(false);

  // Load OCR settings + detect Ollama on mount
  useEffect(() => {
    (async () => {
      const [pref, key, model, oModel] = await Promise.all([
        getSetting<string>('ocr_preference'),
        getSetting<string>('openrouter_api_key'),
        getSetting<string>('openrouter_model'),
        getSetting<string>('ollama_model'),
      ]);
      if (pref) setOcrPref(pref as OCRPreference);
      if (key) setOrKey(key);
      if (model) setOrModel(model);

      setOllamaStatus('checking');
      const ok = await checkOllama();
      setOllamaStatus(ok ? 'ok' : 'none');
      if (ok) {
        const models = await listVisionModels();
        setOllamaModels(models);
        setOllamaModel(oModel ?? selectBestModel(models));
      } else if (oModel) {
        setOllamaModel(oModel);
      }
    })();
  }, []);

  const detectOllama = async () => {
    setOllamaStatus('checking');
    const ok = await checkOllama();
    setOllamaStatus(ok ? 'ok' : 'none');
    if (ok) {
      const models = await listVisionModels();
      setOllamaModels(models);
      if (!ollamaModel) setOllamaModel(selectBestModel(models));
    }
  };

  const copyCmd = async () => {
    await navigator.clipboard.writeText(OLLAMA_CMD);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const saveProfile = async () => {
    if (!name.trim()) { toast(t('namereq'), 'err'); return; }
    setSaving(true);
    try {
      const u = { name: name.trim(), title: title.trim(), institution: institution.trim(), norms, lang: curLang };
      await saveUser(u);
      setUser(u);
      setLang(curLang);
      toast(t('cfgsaved'), 'ok');
    } finally {
      setSaving(false);
    }
  };

  const saveOcr = async () => {
    setSavingOcr(true);
    try {
      await Promise.all([
        saveSetting('ocr_preference', ocrPref),
        saveSetting('openrouter_api_key', orKey.trim()),
        saveSetting('openrouter_model', orModel),
        saveSetting('ollama_model', ollamaModel),
      ]);
      toast(t('ocrsaved'), 'ok');
    } finally {
      setSavingOcr(false);
    }
  };

  const handleExport = async () => {
    const data = await exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lablog-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        await importAll(data);
        toast(t('imported'), 'ok');
        navigate('/');
      } catch (e) {
        toast(`Import error: ${e}`, 'err');
      }
    };
    input.click();
  };

  const handleClear = async () => {
    if (!confirm(t('clrconf'))) return;
    setClearing(true);
    try {
      await clearAll();
      toast(t('cleared'), 'ok');
      navigate('/');
    } finally {
      setClearing(false);
    }
  };

  const ollamaDot = ollamaStatus === 'ok'
    ? 'bg-success' : ollamaStatus === 'none'
    ? 'bg-error' : 'bg-tx3 animate-pulse';

  return (
    <Shell>
      <div className="text-[19px] font-bold mb-4">{t('cfg')}</div>

      {/* Profile */}
      <div className="bg-surface border border-border rounded-card p-4 mb-3 space-y-3">
        <SectionLabel>{lang === 'es' ? 'Perfil' : 'Profile'}</SectionLabel>
        <div>
          <label className={`${lb} after:content-['_*'] after:text-error`}>{t('uname')}</label>
          <input className={il} value={name} onChange={e => setName(e.target.value)} />
        </div>
        <div>
          <label className={lb}>{t('utit')}</label>
          <input className={il} value={title} onChange={e => setTitle(e.target.value)} />
        </div>
        <div>
          <label className={lb}>{t('uinst')}</label>
          <input className={il} value={institution} onChange={e => setInstitution(e.target.value)} />
        </div>
        <div>
          <label className={lb}>{t('dnorm')}</label>
          <div className="flex gap-2">
            {(['GLP', 'GMP', 'ISO'] as Norm[]).map(n => (
              <button
                key={n}
                type="button"
                onClick={() => setNorms(prev =>
                  prev.includes(n)
                    ? prev.length > 1 ? prev.filter(x => x !== n) : prev
                    : [...prev, n]
                )}
                className={`flex-1 py-1.5 rounded-sm border text-[11px] font-bold transition-colors ${
                  norms.includes(n)
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface text-tx2 border-border hover:border-primary'
                }`}
              >
                {n === 'ISO' ? 'ISO 9001' : n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={lb}>{t('lang')}</label>
          <select className={sl} value={curLang} onChange={e => setCurLang(e.target.value as Lang)}>
            <option value="es">Español</option>
            <option value="en">English</option>
          </select>
        </div>
        <Button variant="primary" full disabled={saving} onClick={saveProfile}>
          {saving ? '…' : t('savecfg')}
        </Button>
      </div>

      {/* OCR Engine */}
      <div className="bg-surface border border-border rounded-card p-4 mb-3 space-y-4">
        <SectionLabel>{t('ocrtier')}</SectionLabel>

        {/* Preference selector */}
        <div>
          <label className={lb}>{t('ocrpref')}</label>
          <select className={sl} value={ocrPref} onChange={e => setOcrPref(e.target.value as OCRPreference)}>
            <option value="auto">{t('ocrauto')}</option>
            <option value="ollama">{t('ocrlocal')}</option>
            <option value="cloud">{t('ocrcloud')}</option>
          </select>
        </div>

        {/* Ollama section */}
        <div className={`space-y-2 border border-border rounded-sm p-3 transition-opacity ${ocrPref === 'cloud' ? 'opacity-40 pointer-events-none' : ''}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${ollamaDot}`} />
              <span className="text-[11px] font-bold text-tx2 uppercase tracking-[.04em]">
                Ollama local
              </span>
              <span className="text-[11px] text-tx3">
                {ollamaStatus === 'ok' ? t('ollamaok') : ollamaStatus === 'none' ? t('ollamanone') : '…'}
              </span>
            </div>
            <button
              onClick={detectOllama}
              className="text-[11px] text-primary underline underline-offset-2"
            >
              {t('ollamatest')}
            </button>
          </div>

          {ollamaStatus === 'ok' && ollamaModels.length > 0 ? (
            <div>
              <label className={lb}>{t('ollamamodels')}</label>
              <select className={sl} value={ollamaModel} onChange={e => setOllamaModel(e.target.value)}>
                {ollamaModels.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          ) : ollamaStatus === 'ok' && ollamaModels.length === 0 ? (
            <p className="text-[11px] text-tx3 italic">{t('noollamamodels')}</p>
          ) : null}

          {/* CORS hint */}
          <div className="bg-warning/8 border border-warning/25 rounded-sm p-2 space-y-1.5">
            <p className="text-[11px] text-tx2">{t('ollamahint')}</p>
            <div className="flex items-center gap-2">
              <code className="text-[11px] bg-bg px-2 py-0.5 rounded font-mono text-tx1 flex-1 truncate">
                {OLLAMA_CMD}
              </code>
              <button
                onClick={copyCmd}
                className="text-[11px] text-primary font-semibold whitespace-nowrap"
              >
                {copied ? '✓' : t('ollamacmd')}
              </button>
            </div>
            <a
              href="https://ollama.ai"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-primary underline underline-offset-2"
            >
              {t('ocrinstall')}
            </a>
          </div>
        </div>

        {/* OpenRouter section */}
        <div className={`space-y-2 border border-border rounded-sm p-3 transition-opacity ${ocrPref === 'ollama' ? 'opacity-40 pointer-events-none' : ''}`}>
          <span className="text-[11px] font-bold text-tx2 uppercase tracking-[.04em]">
            OpenRouter cloud
          </span>

          <div>
            <label className={lb}>{t('ocrapi')}</label>
            <div className="flex gap-1.5">
              <input
                className={`${il} flex-1 font-mono text-[12px]`}
                type={showKey ? 'text' : 'password'}
                value={orKey}
                onChange={e => setOrKey(e.target.value)}
                placeholder="sk-or-…"
                autoComplete="off"
              />
              <button
                onClick={() => setShowKey(v => !v)}
                className="px-2.5 border border-border rounded-sm text-tx3 text-sm hover:border-primary transition-colors"
                title={showKey ? 'Ocultar' : 'Mostrar'}
              >
                {showKey ? '🙈' : '👁'}
              </button>
            </div>
            <p className="text-[10px] text-tx3 mt-1">
              {t('orkeyhint')} · {t('orcost')}
            </p>
          </div>

          <div>
            <label className={lb}>{t('ocrmodel')}</label>
            <select className={sl} value={orModel} onChange={e => setOrModel(e.target.value)}>
              {VLM_MODELS.map(m => (
                <option key={m.id} value={m.id}>
                  {m.label} — {m.cost}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Button variant="primary" full disabled={savingOcr} onClick={saveOcr}>
          {savingOcr ? '…' : lang === 'es' ? 'Guardar configuración OCR' : 'Save OCR settings'}
        </Button>
      </div>

      {/* Data */}
      <div className="bg-surface border border-border rounded-card p-4 mb-3 space-y-2">
        <SectionLabel>{lang === 'es' ? 'Datos' : 'Data'}</SectionLabel>
        <Button full onClick={handleExport}>↓ {t('expdata')}</Button>
        <Button full onClick={handleImport}>↑ {t('impdata')}</Button>
      </div>

      {/* Danger zone */}
      <div className="bg-surface border border-error/30 rounded-card p-4">
        <SectionLabel>{lang === 'es' ? 'Zona de riesgo' : 'Danger zone'}</SectionLabel>
        <Button
          full
          disabled={clearing}
          onClick={handleClear}
          className="border-error/40 text-error hover:bg-error/5"
        >
          {clearing ? '…' : `⚠ ${t('clrdata')}`}
        </Button>
      </div>

      {/* About */}
      <div className="mt-4 text-center text-[11px] text-tx3 space-y-0.5">
        <div className="font-semibold">LabLog v2.0</div>
        <div>{t('nosrv')}</div>
        <div>{t('complies')} GLP · GMP · ISO 9001</div>
      </div>
    </Shell>
  );
};
