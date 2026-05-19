import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app.store';
import { createEntry } from '@/db/queries/entries';
import { sha256 } from '@/lib/crypto';
import { initials, nowISO } from '@/lib/format';
import { t } from '@/i18n';
import { Button } from '@/components/ui/Button';

interface Props { onBack: () => void }

export const StepSign = ({ onBack }: Props) => {
  const navigate = useNavigate();
  const { draft, ocrImage, user, toast, setDraft, clearOCR } = useAppStore(s => ({
    draft: s.draft, ocrImage: s.ocrImage,
    user: s.user, toast: s.toast, setDraft: s.setDraft, clearOCR: s.clearOCR,
  }));

  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!draft) return null;
  const today = new Date().toISOString().split('T')[0];

  const save = async () => {
    if (!confirmed) return;
    setSaving(true);
    try {
      const signedAt = nowISO();
      const images = ocrImage ? [ocrImage] : [];
      const finalEntry = { ...draft, signed: true, signedAt, images };
      const hash = await sha256(JSON.stringify({ ...finalEntry, images: [] }));
      const id = await createEntry({ ...finalEntry, hash });
      toast(t('signed'), 'ok');
      setDraft(null);
      clearOCR();
      navigate(`/entry/${id}`, { replace: true });
    } catch (err) {
      toast(`Error: ${err}`, 'err');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="bg-surface border border-border rounded-card p-4">
        <div className="text-[11px] font-bold text-primary uppercase tracking-[.08em] mb-3">{t('signtit')}</div>

        {/* User card */}
        <div className="flex items-center gap-3 border border-border rounded-sm px-3 py-2.5 mb-3">
          <div className="w-10 h-10 rounded-full bg-primary-light text-primary flex items-center justify-center font-bold text-sm flex-shrink-0">
            {initials(draft.author)}
          </div>
          <div>
            <div className="font-semibold text-sm">{draft.author}</div>
            <div className="text-xs text-tx2">{draft.authorTitle} · {user?.institution}</div>
          </div>
        </div>

        <div className="mb-3">
          <label className="block text-[11px] font-semibold text-tx2 uppercase tracking-[.04em] mb-1">{t('signdate')}</label>
          <input className="w-full px-2.5 py-2 border border-border rounded-sm text-sm bg-bg text-tx2" readOnly value={today} />
        </div>

        <label className="flex items-start gap-2.5 bg-bg rounded-sm p-3 mb-3 cursor-pointer">
          <input
            type="checkbox"
            className="mt-0.5 w-4 h-4 accent-primary flex-shrink-0"
            checked={confirmed}
            onChange={e => setConfirmed(e.target.checked)}
          />
          <span className="text-[13px] leading-relaxed">{t('signconf')}</span>
        </label>

        <div className="flex items-center gap-2 bg-primary-light text-primary rounded-sm px-3 py-2 text-xs">
          <span>🔐</span>
          <span>{t('sealed')}</span>
        </div>
      </div>

      <div className="flex gap-2">
        <Button onClick={onBack} disabled={saving}>{t('back')}</Button>
        <Button variant="primary" full disabled={!confirmed || saving} onClick={save}>
          {saving ? '…' : t('signbtn')}
        </Button>
      </div>
    </div>
  );
};
