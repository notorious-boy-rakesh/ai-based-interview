import { forwardRef, InputHTMLAttributes, ReactNode, useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, helperText, type = 'text', leftIcon, className = '', containerClassName = '', id, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';

  return (
    <div className={`w-full ${containerClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="block font-mono text-[11px] uppercase tracking-[0.12em] text-ash mb-1.5"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ash">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-err` : helperText ? `${inputId}-help` : undefined}
          className={`w-full rounded bg-elevated dark:bg-carbon border text-chalk placeholder:text-ash/55 text-sm py-2.5 transition-colors duration-150 ${
            leftIcon ? 'pl-10' : 'pl-3.5'
          } ${isPassword ? 'pr-10' : 'pr-3.5'} ${
            error
              ? 'border-semantic-error focus:border-semantic-error'
              : 'border-bordergrey focus:border-acidtext'
          } ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-ash hover:text-chalk"
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && (
        <p id={`${inputId}-err`} className="mt-1.5 text-xs text-semantic-error">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={`${inputId}-help`} className="mt-1.5 text-xs text-ash">
          {helperText}
        </p>
      )}
    </div>
  );
});
