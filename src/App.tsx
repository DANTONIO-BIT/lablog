import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAppStore } from '@/store/app.store';
import { getDB } from '@/db/client';
import { getUser } from '@/db/queries/settings';
import { setLang } from '@/i18n';
import { Home } from '@/views/Home';
import { Onboarding } from '@/views/Onboarding';
import { NewProject } from '@/views/NewProject';
import { Project } from '@/views/Project';
import { NewEntry } from '@/views/NewEntry';
import { EntryView } from '@/views/EntryView';
import { Search } from '@/views/Search';
import { Settings } from '@/views/Settings';

const Splash = () => (
  <div className="min-h-dvh flex flex-col items-center justify-center bg-bg gap-3">
    <div className="text-5xl">🔬</div>
    <div className="text-primary font-bold text-lg">LabLog</div>
    <div className="w-32 h-1 bg-border rounded-full overflow-hidden">
      <div className="h-full bg-primary rounded-full animate-pulse" style={{ width: '60%' }} />
    </div>
  </div>
);

export default function App() {
  const [ready, setReady] = useState(false);
  const { user, setUser, setLang: storeLang } = useAppStore(s => ({
    user: s.user, setUser: s.setUser, setLang: s.setLang,
  }));

  useEffect(() => {
    (async () => {
      await getDB();
      const u = await getUser();
      if (u) {
        setUser(u);
        setLang(u.lang);
        storeLang(u.lang);
      }
      setReady(true);
    })();
  }, [setUser, storeLang]);

  if (!ready) return <Splash />;

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/" element={user ? <Home /> : <Navigate to="/onboarding" replace />} />
        <Route path="/onboarding" element={!user ? <Onboarding /> : <Navigate to="/" replace />} />
        <Route path="/project/new" element={user ? <NewProject /> : <Navigate to="/onboarding" replace />} />
        <Route path="/project/:id" element={user ? <Project /> : <Navigate to="/onboarding" replace />} />
        <Route path="/entry/new" element={user ? <NewEntry /> : <Navigate to="/onboarding" replace />} />
        <Route path="/entry/:id" element={user ? <EntryView /> : <Navigate to="/onboarding" replace />} />
        <Route path="/search" element={user ? <Search /> : <Navigate to="/onboarding" replace />} />
        <Route path="/settings" element={user ? <Settings /> : <Navigate to="/onboarding" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
