import { forwardRef, useId } from 'react';

export const Select = forwardRef(function Select(
  { label, error, options = [], placeholder, id, className = '', wrapperClassName = '', ...props },
  ref
) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className={`flex flex-col gap-1.5 ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        aria-invalid={Boolean(error)}
        className={`w-full rounded-xl bg-surface-container-low border transition-colors px-4 py-3 text-sm text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 ${
          error
            ? 'border-error focus:border-error focus:ring-error/20'
            : 'border-brand-border focus:border-primary focus:ring-primary/15'
        } ${className}`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => {
          const value = typeof opt === 'string' ? opt : opt.value;
          const text = typeof opt === 'string' ? opt : opt.label;
          return (
            <option key={value} value={value}>
              {text}
            </option>
          );
        })}
      </select>
      {error && (
        <p role="alert" className="text-xs text-error font-medium">
          {error}
        </p>
      )}
    </div>
  );
});
