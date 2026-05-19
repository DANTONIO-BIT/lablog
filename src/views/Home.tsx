import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app.store';
import { listProjects, countEntries } from '@/db/queries/projects';
import { fmtDate } from '@/lib/format';
import { t } from '@/i18n';
import { Shell } from '@/components/Shell';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { Project } from '@/types';

export const Home = () => {
  const navigate = useNavigate();
  const { user, lang, setActiveProject } = useAppStore(s => ({
    user: s.user, lang: s.lang, setActiveProject: s.setActiveProject,
  }));
  const [projects, setProjects] = useState<Project[]>([]);
  const [counts, setCounts] = useState<Record<number, number>>({});

  useEffect(() => {
    listProjects().then(async ps => {
      setProjects(ps);
      const c: Record<number, number> = {};
      await Promise.all(ps.map(p => countEntries(p.id).then(n => { c[p.id] = n; })));
      setCounts(c);
    });
  }, [lang]);

  const goProject = (id: number) => {
    setActiveProject(id);
    navigate(`/project/${id}`);
  };

  return (
    <Shell>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1">
          <div className="text-[19px] font-bold">{t('dash')}</div>
          <div className="text-xs text-tx3">{user?.name} · {user?.institution}</div>
        </div>
        <Button variant="primary" size="sm" onClick={() => navigate('/project/new')}>
          + {t('newprj')}
        </Button>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-12 text-tx3">
          <div className="text-5xl mb-3">🧪</div>
          <div className="text-[15px] font-semibold mb-1">{t('noproj')}</div>
          <div className="text-sm">{t('noprojs')}</div>
        </div>
      ) : (
        projects.map(p => (
          <Card key={p.id} className="cursor-pointer hover:border-primary/40 transition-colors" onClick={() => goProject(p.id)}>
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="flex-1 font-medium text-[15px]">{p.name}</div>
              <div className="flex gap-1">{p.norms.map(n => <Badge key={n} norm={n} />)}</div>
            </div>
            <div className="text-xs text-tx3">
              {fmtDate(p.createdAt, lang)} · {counts[p.id] ?? 0} {t('entries')}
            </div>
          </Card>
        ))
      )}
    </Shell>
  );
};
