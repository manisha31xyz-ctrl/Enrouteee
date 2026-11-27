import { forwardRef, useId } from 'react';

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, rows = 4, id, className = '', wrapperClassName = '', ...props },
  ref
) {
  const generatedId = useId();
  const textareaId = id || generatedId;

  return (
    <div className={`flex flex-col gap-1.5 ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={textareaId}
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-xl bg-surface-container-low border transition-colors px-4 py-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 ${
          error
            ? 'border-error focus:border-error focus:ring-error/20'
            : 'border-brand-border focus:border-primary focus:ring-primary/15'
        } ${className}`}
        {...props}
      />
      {error && (
        <p role="alert" className="text-xs text-error font-medium">
          {error}
        </p>
      )}
      {!error && hint && <p className="text-xs text-on-surface-variant">{hint}</p>}
    </div>
  );
});
