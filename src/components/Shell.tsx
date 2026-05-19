import { useLocation, useNavigate } from 'react-router-dom';
import { useAppStore } from '@/store/app.store';
import { t } from '@/i18n';
import { ToastStack } from '@/components/ui/Toast';

interface Props { children: React.ReactNode; title?: string; back?: string }

export const Shell = ({ children, title, back }: Props) => {
  const navigate = useNavigate();
  const loc = useLocation();
  const { lang, setLang } = useAppStore(s => ({ lang: s.lang, setLang: s.setLang }));

  const toggleLang = () => setLang(lang === 'es' ? 'en' : 'es');

  const navItems = [
    { to: '/',        icon: '⊞', label: t('dash') },
    { to: '/entry/new', icon: '+', label: t('newentry'), big: true },
    { to: '/search',  icon: '⌕', label: t('search') },
    { to: '/settings', icon: '⚙', label: t('cfg') },
  ];

  return (
    <div className="max-w-app mx-auto min-h-dvh flex flex-col">
      {/* Topbar */}
      <header className="flex items-center gap-2 px-4 py-3 bg-surface border-b border-border sticky top-0 z-40">
        {back && (
          <button onClick={() => navigate(back)} className="w-8 h-8 flex items-center justify-center rounded-sm hover:bg-primary-light text-tx2 hover:text-primary text-lg">
            ←
          </button>
        )}
        <div className="flex-1">
          {title
            ? <span className="text-[17px] font-bold">{title}</span>
            : <span className="text-[18px] font-bold text-primary tracking-tight">Lab<span className="font-normal text-tx3 text-sm ml-0.5">Log</span></span>
          }
        </div>
        <button onClick={toggleLang} className="w-8 h-8 flex items-center justify-center rounded-sm hover:bg-primary-light text-lg" title="ES/EN">
          🌐
        </button>
      </header>

      {/* Page */}
      <main className="flex-1 p-4 pb-24 page-enter">
        {children}
      </main>

      {/* Bottom nav */}
      <nav className="flex fixed bottom-0 left-0 right-0 max-w-app mx-auto bg-surface border-t border-border z-40">
        {navItems.map(n => (
          <button
            key={n.to}
            onClick={() => navigate(n.to)}
            className={`flex-1 flex flex-col items-center py-2 pb-1.5 gap-0.5 text-[10px] border-none bg-transparent cursor-pointer transition-colors ${
              loc.pathname === n.to ? 'text-primary font-semibold' : 'text-tx3 hover:text-tx2'
            }`}
          >
            <span className={n.big ? 'text-2xl leading-none font-light' : 'text-[21px] leading-none'}>{n.icon}</span>
            <span>{n.label}</span>
          </button>
        ))}
      </nav>

      <ToastStack />
    </div>
  );
};
