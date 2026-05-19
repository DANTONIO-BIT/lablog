import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppStore } from '@/store/app.store';
import { getProject } from '@/db/queries/projects';
import { listEntries } from '@/db/queries/entries';
import { fmtDate } from '@/lib/format';
import { t } from '@/i18n';
import { Shell } from '@/components/Shell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { Project as ProjectType, Entry } from '@/types';

export const Project = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lang, setActiveProject, setDraft, clearOCR } = useAppStore(s => ({
    lang: s.lang, setActiveProject: s.setActiveProject,
    setDraft: s.setDraft, clearOCR: s.clearOCR,
  }));
  const [project, setProject] = useState<ProjectType | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    const pid = parseInt(id ?? '0', 10);
    setActiveProject(pid);
    getProject(pid).then(setProject);
    listEntries(pid).then(setEntries);
  }, [id, setActiveProject]);

  const goNewEntry = () => {
    setDraft(null);
    clearOCR();
    navigate('/entry/new');
  };

  if (!project) return null;

  return (
    <Shell back="/">
      <div className="flex items-center gap-2 mb-3">
        <div className="flex-1">
          <div className="text-[17px] font-bold">{project.name}</div>
          <div className="flex gap-1 mt-1">
            {project.norms.map(n => <Badge key={n} norm={n} />)}
          </div>
        </div>
      </div>

      <Card>
        {entries.length === 0 ? (
          <div className="text-center py-7 text-tx3">
            <div className="text-4xl mb-2">📋</div>
            <div>{t('noent')}</div>
            <div className="text-xs mt-1">{t('noents')}</div>
          </div>
        ) : (
          <div>
            {entries.map(e => (
              <div
                key={e.id}
                className="flex items-start gap-3 py-2.5 border-b border-border last:border-0 cursor-pointer hover:opacity-70 transition-opacity"
                onClick={() => navigate(`/entry/${e.id}`)}
              >
                <div className="text-[11px] font-semibold text-tx3 min-w-[72px] pt-0.5 font-mono">{e.entryNum}</div>
                <div className="flex-1">
                  <div className="text-sm font-medium">{e.title || (lang === 'es' ? 'Sin título' : 'Untitled')}</div>
                  <div className="text-xs text-tx3 mt-0.5">{fmtDate(e.date, lang)} · {e.author} {e.signed ? '✓' : ''}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* FAB */}
      <button
        onClick={goNewEntry}
        className="fixed bottom-20 right-4 w-13 h-13 rounded-full bg-primary text-white text-3xl flex items-center justify-center shadow-fab hover:bg-primary-dark transition-colors z-30 no-print"
        style={{ width: 52, height: 52 }}
      >
        +
      </button>
    </Shell>
  );
};
