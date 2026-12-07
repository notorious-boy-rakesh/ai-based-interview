import { Info } from 'lucide-react';

export function DemoBanner({ title = 'Frontend Demonstration Mode', description }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-brand-200/90 dark:border-brand-800/80 bg-brand-50/70 dark:bg-brand-950/30 px-3.5 py-2.5 text-xs sm:text-sm text-brand-900 dark:text-brand-200">
      <Info className="h-4 w-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <span className="font-semibold">{title}: </span>
        <span>{description}</span>
      </div>
    </div>
  );
}
