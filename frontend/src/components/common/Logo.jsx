import { Sparkles } from 'lucide-react';

export function Logo({ size = 'md', showTag = false }) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-lg bg-gradient-to-br from-brand-600 to-violet-600 flex items-center justify-center text-white shadow-sm`}
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="flex items-center gap-2">
        <span className={`${textSize} font-bold tracking-tight text-slate-900 dark:text-white`}>
          Skill<span className="text-brand-600 dark:text-brand-400">Nex</span>
        </span>
        {showTag && (
          <span className="hidden sm:inline-flex items-center rounded-md bg-brand-50 dark:bg-brand-950/70 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
            Demo
          </span>
        )}
      </div>
    </div>
  );
}
