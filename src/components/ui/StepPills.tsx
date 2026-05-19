import { cn } from '@/lib/cn';

interface Props { steps: string[]; current: number }

export const StepPills = ({ steps, current }: Props) => (
  <div className="flex gap-1.5 mb-3 overflow-x-auto pb-0.5">
    {steps.map((s, i) => (
      <div
        key={i}
        className={cn(
          'flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap',
          i < current  && 'bg-success-light text-success border-transparent',
          i === current && 'bg-primary text-white border-transparent',
          i > current  && 'bg-surface text-tx3 border-border',
        )}
      >
        <span className={cn(
          'w-4 h-4 rounded-full flex items-center justify-center text-[9px]',
          i < current && 'bg-success/20',
          i === current && 'bg-white/20',
          i > current && 'bg-border/40',
        )}>
          {i < current ? '✓' : i + 1}
        </span>
        {s}
      </div>
    ))}
  </div>
);
