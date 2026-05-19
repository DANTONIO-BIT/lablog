import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export const Card = ({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('bg-surface border border-border rounded-card p-4 mb-2.5', className)}
    {...rest}
  >
    {children}
  </div>
);

export const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[11px] font-bold text-primary uppercase tracking-[.08em] pt-3 pb-2 border-b border-border mb-3">
    {children}
  </div>
);

export const FieldRow = ({ label, value }: { label: string; value?: string | null }) => {
  if (!value) return null;
  return (
    <div className="py-1.5 border-b border-border">
      <div className="text-[10px] font-bold text-tx3 uppercase tracking-[.05em]">{label}</div>
      <div className="text-[13px] mt-0.5 whitespace-pre-wrap leading-relaxed">{value}</div>
    </div>
  );
};
