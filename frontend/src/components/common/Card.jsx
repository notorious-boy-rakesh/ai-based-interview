export function Card({ children, className = '', hover = false, padding = 'p-5 sm:p-6', ...props }) {
  return (
    <div
      className={`surface-card ${padding} ${
        hover ? 'transition-all duration-200 hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-elevated' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex flex-wrap items-start justify-between gap-3 mb-4 ${className}`}>
      <div>
        <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
        {subtitle && <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
