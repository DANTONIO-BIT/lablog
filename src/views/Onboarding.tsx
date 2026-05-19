import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app.store';
import { saveUser } from '@/db/queries/settings';
import { t } from '@/i18n';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { Norm, Lang } from '@/types';

export const Onboarding = () => {
  const navigate = useNavigate();
  const { setUser, toast, setLang: storeLang } = useAppStore(s => ({
    setUser: s.setUser, toast: s.toast, setLang: s.setLang,
  }));

  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [institution, setInstitution] = useState('');
  const [norms, setNorms] = useState<Norm[]>(['GLP']);
  const [langSel, setLangSel] = useState<Lang>('es');

  const submit = async () => {
    if (!name.trim()) { toast(t('namereq'), 'err'); return; }
    const user = { name: name.trim(), title, institution, norms, lang: langSel };
    await saveUser(user);
    storeLang(langSel);
    setUser(user);
    navigate('/', { replace: true });
  };

  const label = 'block text-[11px] font-semibold text-tx2 uppercase tracking-[.04em] mb-1';
  const input = 'w-full px-3 py-2 border border-border rounded-sm text-sm bg-surface text-tx1 focus:outline-none focus:border-primary transition-colors';

  return (
    <div className="min-h-dvh flex items-center justify-center p-6 bg-bg">
      <div className="w-full max-w-sm">
        <div className="text-center mb-7">
          <div className="text-5xl mb-2">🔬</div>
          <h1 className="text-xl font-bold text-primary mb-1">{t('welcome')}</h1>
          <p className="text-tx2 text-sm">{t('welcomesub')}</p>
        </div>
        <Card>
          <p className="text-sm text-tx2 mb-4">{t('setup')}</p>

          <div className="mb-3">
            <label className={label}>{t('uname')} *</label>
            <input className={input} value={name} onChange={e => setName(e.target.value)}
              placeholder="Dr. Ana García / Carlos López" />
          </div>
          <div className="mb-3">
            <label className={label}>{t('utit')}</label>
            <input className={input} value={title} onChange={e => setTitle(e.target.value)}
              placeholder="Investigador/a Principal" />
          </div>
          <div className="mb-3">
            <label className={label}>{t('uinst')}</label>
            <input className={input} value={institution} onChange={e => setInstitution(e.target.value)}
              placeholder="UNAM / Laboratorio Farma X" />
          </div>
          <div className="mb-3">
            <label className={label}>{t('dnorm')}</label>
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
                  className={`flex-1 py-2 rounded-sm border text-[12px] font-bold transition-colors ${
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
          <div className="mb-4">
            <label className={label}>{t('lang')}</label>
            <select className={input} value={langSel} onChange={e => setLangSel(e.target.value as Lang)}>
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </div>

          <Button variant="primary" full onClick={submit}>{t('gostart')}</Button>
        </Card>
      </div>
    </div>
  );
};
