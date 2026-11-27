const BADGE_STYLES = {
  lime: 'bg-secondary-container text-on-secondary-fixed',
  forest: 'bg-primary text-on-primary',
  success: 'bg-tertiary-fixed text-on-tertiary-fixed',
  warning: 'bg-amber-100 text-amber-900',
  error: 'bg-error-container text-on-error-container',
  neutral: 'bg-surface-container-high text-on-surface-variant',
};

export function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide ${
        BADGE_STYLES[variant] || BADGE_STYLES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
