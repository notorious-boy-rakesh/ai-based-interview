import { HTMLAttributes, ReactNode } from 'react';

interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  surface?: 'charcoal' | 'elevated' | 'carbon';
  padding?: string;
  interactive?: boolean;
}

export function Panel({
  children,
  surface = 'charcoal',
  padding = 'p-5 sm:p-6',
  interactive = false,
  className = '',
  ...props
}: PanelProps) {
  const bgMap = {
    carbon: 'bg-carbon border border-bordergrey',
    charcoal: 'bg-charcoal border border-bordergrey',
    elevated: 'bg-elevated border border-bordergrey shadow-sm',
  };

  return (
    <div
      className={`rounded-md ${bgMap[surface]} ${padding} ${
        interactive ? 'transition-colors duration-150 hover:border-moss' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}

export function SectionHeading({ eyebrow, title, subtitle, action, className = '' }: SectionHeadingProps) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-4 ${className}`}>
      <div>
        {eyebrow && (
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-copper mb-1.5">
            {eyebrow}
          </p>
        )}
        <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-chalk">
          {title}
        </h2>
        {subtitle && <p className="mt-1 text-sm text-ash max-w-2xl">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
