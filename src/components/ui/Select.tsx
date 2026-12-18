import { forwardRef, SelectHTMLAttributes, useId } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: Array<string | SelectOption>;
  containerClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, options, className = '', containerClassName = '', id, ...props },
  ref
) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className={`w-full ${containerClassName}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ash mb-1.5"
        >
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        aria-invalid={Boolean(error)}
        className={`w-full rounded bg-elevated dark:bg-carbon border text-chalk text-sm py-2.5 px-3 transition-colors duration-150 ${
          error ? 'border-semantic-error' : 'border-bordergrey focus:border-acidtext'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => {
          const val = typeof opt === 'string' ? opt : opt.value;
          const lbl = typeof opt === 'string' ? opt : opt.label;
          return (
            <option key={val} value={val} className="bg-charcoal text-chalk">
              {lbl}
            </option>
          );
        })}
      </select>
      {error && <p className="mt-1.5 text-xs text-semantic-error">{error}</p>}
    </div>
  );
});
