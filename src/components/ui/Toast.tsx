import { useAppStore } from '@/store/app.store';
import { cn } from '@/lib/cn';

const typeCls = {
  ok:   'bg-[#1A1A18] text-white',
  err:  'bg-error text-white',
  info: 'bg-primary text-white',
};

export const ToastStack = () => {
  const toasts = useAppStore(s => s.toasts);
  return (
    <div className="fixed bottom-20 left-0 right-0 flex flex-col items-center gap-2 z-50 pointer-events-none max-w-app mx-auto px-4">
      {toasts.map(t => (
        <div
          key={t.id}
          className={cn('px-4 py-2 rounded-full text-sm whitespace-nowrap shadow-fab animate-[fadeUp_.15s_ease_both]', typeCls[t.type])}
        >
          {t.msg}
        </div>
      ))}
    </div>
  );
};
