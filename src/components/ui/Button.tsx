import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  full?: boolean;
}

const variantCls = {
  primary:   'bg-primary text-white border-primary hover:bg-primary-dark hover:border-primary-dark',
  secondary: 'bg-surface text-tx1 border-border hover:bg-primary-light hover:border-primary hover:text-primary',
  danger:    'bg-error-light text-error border-transparent hover:bg-red-200',
  ghost:     'bg-transparent text-tx2 border-transparent hover:bg-primary-light hover:text-primary',
};

export const Button = forwardRef<HTMLButtonElement, Props>(
  ({ variant = 'secondary', size = 'md', full, className, children, ...rest }, ref) => (
    <button
      ref={ref}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm border font-medium transition-colors duration-100',
        'disabled:opacity-45 disabled:cursor-not-allowed font-sans',
        size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm',
        full && 'w-full justify-center',
        variantCls[variant],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  )
);
Button.displayName = 'Button';
