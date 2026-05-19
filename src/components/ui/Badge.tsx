import { cn } from '@/lib/cn';
import type { Norm } from '@/types';

const cls: Record<Norm, string> = {
  GLP: 'bg-success-light text-success',
  GMP: 'bg-primary-light text-primary',
  ISO: 'bg-warning-light text-warning',
};

export const Badge = ({ norm, label, className }: { norm: Norm; label?: string; className?: string }) => (
  <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded tracking-[.04em]', cls[norm], className)}>
    {label ?? norm}
  </span>
);
