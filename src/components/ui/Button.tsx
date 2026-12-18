import { ButtonHTMLAttributes, forwardRef, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'acid' | 'copper' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANTS: Record<ButtonVariant, string> = {
  acid: 'bg-acid text-onaccent hover:brightness-95 font-semibold border border-acidtext/25 shadow-sm',
  copper: 'bg-peach dark:bg-copper text-onaccent hover:brightness-95 font-semibold border border-copper/35 shadow-sm',
  outline: 'bg-elevated/80 text-chalk border border-bordergrey hover:border-ash hover:bg-charcoal',
  ghost: 'bg-transparent text-ash border border-transparent hover:text-chalk hover:bg-charcoal/70',
  danger: 'bg-semantic-error/15 text-semantic-error border border-semantic-error/50 hover:bg-semantic-error/25',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-sm tracking-wide gap-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    children,
    variant = 'acid',
    size = 'md',
    loading = false,
    disabled = false,
    leftIcon,
    rightIcon,
    className = '',
    type = 'button',
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded font-medium transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
});
