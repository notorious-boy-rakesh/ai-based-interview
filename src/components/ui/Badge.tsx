import { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'acid' | 'copper' | 'moss' | 'success' | 'warning' | 'error';

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: 'bg-elevated text-ash border-bordergrey',
  acid: 'bg-acid/75 dark:bg-acid/12 text-onaccent dark:text-acid border-acidtext/30 dark:border-acid/40',
  copper: 'bg-peach/70 dark:bg-copper/15 text-onaccent dark:text-copper border-copper/35',
  moss: 'bg-softgreen/80 dark:bg-moss/25 text-onaccent dark:text-chalk border-bordergrey dark:border-moss',
  success: 'bg-softgreen/75 dark:bg-semantic-success/15 text-semantic-success border-semantic-success/40',
  warning: 'bg-warmyellow/85 dark:bg-semantic-warning/15 text-semantic-warning border-semantic-warning/40',
  error: 'bg-peach/75 dark:bg-semantic-error/15 text-semantic-error border-semantic-error/45',
};

export function Badge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[11px] font-medium tracking-wide ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
