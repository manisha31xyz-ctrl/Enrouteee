import { forwardRef, useId } from 'react';

/**
 * Labeled toggle/checkbox field. Renders as a switch by default.
 * @param {{ label?: string, hint?: string, error?: string, variant?: 'switch'|'checkbox' }} props
 */
export const Checkbox = forwardRef(function Checkbox(
  { label, hint, error, variant = 'switch', id, className = '', wrapperClassName = '', ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className={`flex flex-col gap-1 ${wrapperClassName}`}>
      <label htmlFor={inputId} className="flex items-start justify-between gap-4 cursor-pointer select-none">
        <span>
          {label && <span className="block text-sm font-semibold text-on-surface">{label}</span>}
          {hint && <span className="block text-xs text-on-surface-variant">{hint}</span>}
        </span>
        <span className="relative shrink-0 mt-0.5">
          <input ref={ref} id={inputId} type="checkbox" className="sr-only peer" {...props} />
          {variant === 'switch' ? (
            <>
              <span className="block w-11 h-6 rounded-full bg-surface-container-high peer-checked:bg-primary transition-colors" />
              <span className="absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
            </>
          ) : (
            <span
              className={`block w-5 h-5 rounded-md border-2 transition-colors ${
                props.checked ? 'bg-primary border-primary' : 'border-outline-variant'
              }`}
            />
          )}
        </span>
      </label>
      {error && (
        <p role="alert" className="text-xs text-error font-medium">
          {error}
        </p>
      )}
    </div>
  );
});
