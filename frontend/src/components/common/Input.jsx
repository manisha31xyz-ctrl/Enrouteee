import { forwardRef, useId } from 'react';

export const Input = forwardRef(function Input(
  { label, error, hint, icon, id, datalist, className = '', wrapperClassName = '', ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const hasDatalist = Array.isArray(datalist) && datalist.length > 0;
  const listId = hasDatalist ? `${inputId}-list` : undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${wrapperClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {icon && (
          <span className="absolute left-3.5 text-on-surface-variant pointer-events-none flex items-center">
            {icon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          list={listId}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-xl bg-surface-container-low border transition-colors px-4 py-3 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:bg-surface-container-lowest focus:ring-2 ${
            icon ? 'pl-11' : ''
          } ${
            error
              ? 'border-error focus:border-error focus:ring-error/20'
              : 'border-brand-border focus:border-primary focus:ring-primary/15'
          } ${className}`}
          {...props}
        />
      </div>
      {hasDatalist && (
        <datalist id={listId}>
          {datalist.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      )}
      {error && (
        <p role="alert" className="text-xs text-error font-medium">
          {error}
        </p>
      )}
      {!error && hint && <p className="text-xs text-on-surface-variant">{hint}</p>}
    </div>
  );
});
