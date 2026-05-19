import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app.store';
import { getProject } from '@/db/queries/projects';
import { countEntries } from '@/db/queries/projects';
import { t } from '@/i18n';
import { nowISO, entryNum } from '@/lib/format';
import { Shell } from '@/components/Shell';
import { Badge } from '@/components/ui/Badge';
import { StepPills } from '@/components/ui/StepPills';
import { StepCapture } from './StepCapture';
import { StepForm } from './StepForm';
import { StepChecklist } from './StepChecklist';
import { StepSign } from './StepSign';
import { parseOCR } from '@/modules/ocr/useOCR';

export const NewEntry = () => {
  const navigate = useNavigate();
  const {
    activeProjectId, draft, setDraft, parsedOCR, ocrText, ocrImage,
    user, wizardStep, setStep,
  } = useAppStore(s => ({
    activeProjectId: s.activeProjectId, draft: s.draft, setDraft: s.setDraft,
    parsedOCR: s.parsedOCR, ocrText: s.ocrText, ocrImage: s.ocrImage,
    user: s.user, wizardStep: s.wizardStep, setStep: s.setStep,
  }));

  // Redirect if no project
  useEffect(() => {
    if (!activeProjectId) { navigate('/'); return; }
    if (draft) return;

    (async () => {
      const proj = await getProject(activeProjectId);
      if (!proj || !user) return;
      const cnt = await countEntries(activeProjectId);
      setDraft({
        projectId: activeProjectId,
        projectName: proj.name,
        norms: proj.norms,
        entryNum: entryNum(activeProjectId, cnt),
        date: nowISO(),
        author: user.name,
        authorTitle: user.title,
        title: '', objective: '',
        materials: [{ name: '', qty: '', lot: '', exp: '', supplier: '' }],
        equipment: [{ name: '', model: '', cal: '' }],
        env: { temp: '', hum: '', pressure: '' },
        procedure: '', observations: '', deviations: '', conclusions: '', references: '',
        batch: '', productCode: '', operator: user.name, verifier: '',
        mfgStep: '', docNum: '', processRef: '', revision: '', ncRef: '',
        checklist: {}, images: [], signed: false, signedAt: null, hash: '',
      });
    })();
  }, [activeProjectId, draft, user, setDraft, navigate]);

  // Apply OCR on advance from step 0
  const handleNext0 = () => {
    if (ocrText && draft) {
      const parsed = parsedOCR ?? parseOCR(ocrText);
      const images = ocrImage ? [ocrImage] : [];
      setDraft({
        ...draft,
        title: parsed.title || draft.title,
        objective: parsed.objective || draft.objective,
        procedure: parsed.procedure || draft.procedure,
        observations: parsed.observations || draft.observations,
        conclusions: parsed.conclusions || draft.conclusions,
        deviations: parsed.deviations || draft.deviations,
        images,
      });
    }
    setStep(1);
  };

  if (!draft) return null;
  const steps = [t('scap'), t('sform'), t('schk'), t('ssign')];
  const back = wizardStep > 0 ? () => setStep(wizardStep - 1) : () => navigate(`/project/${activeProjectId}`);

  return (
    <Shell back={`/project/${activeProjectId}`}>
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1 text-[16px] font-bold">{t('newentry')}</div>
        <div className="flex gap-1">
          {draft.norms.map(n => <Badge key={n} norm={n} />)}
        </div>
      </div>
      <StepPills steps={steps} current={wizardStep} />

      {wizardStep === 0 && <StepCapture onNext={handleNext0} onSkip={() => setStep(1)} />}
      {wizardStep === 1 && <StepForm onNext={() => setStep(2)} onBack={back} />}
      {wizardStep === 2 && <StepChecklist onNext={() => setStep(3)} onBack={() => setStep(1)} onForce={() => setStep(3)} />}
      {wizardStep === 3 && <StepSign onBack={() => setStep(2)} />}
    </Shell>
  );
};
