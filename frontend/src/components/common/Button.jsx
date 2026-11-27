import { forwardRef } from 'react';

const VARIANTS = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-container focus-visible:ring-primary shadow-sm',
  lime:
    'bg-secondary-container text-on-secondary-fixed hover:bg-secondary-fixed-dim focus-visible:ring-secondary shadow-sm',
  secondary:
    'bg-surface-container-low text-on-surface hover:bg-surface-container focus-visible:ring-primary border border-brand-border',
  outline:
    'bg-transparent text-primary border border-primary/30 hover:bg-primary/5 focus-visible:ring-primary',
  danger:
    'bg-error text-on-error hover:opacity-90 focus-visible:ring-error shadow-sm',
  ghost:
    'bg-transparent text-on-surface-variant hover:text-primary hover:bg-surface-container-low focus-visible:ring-primary',
};

const SIZES = {
  sm: 'px-3.5 py-1.5 text-xs font-semibold rounded-full',
  md: 'px-5 py-2.5 text-sm font-semibold rounded-full',
  lg: 'px-7 py-3.5 text-base font-semibold rounded-full',
};

export const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    type = 'button',
    loading = false,
    disabled = false,
    className = '',
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && (
        <span
          className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
});
