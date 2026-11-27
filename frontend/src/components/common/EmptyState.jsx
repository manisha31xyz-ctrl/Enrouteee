import { Button } from './Button';

export function EmptyState({
  icon = 'directions_car',
  title = 'Nothing here yet',
  description,
  actionLabel,
  onAction,
  secondaryAction,
}) {
  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-brand-border px-6 py-14 text-center flex flex-col items-center max-w-xl mx-auto shadow-subtle">
      <div className="w-16 h-16 rounded-2xl bg-brand-pill flex items-center justify-center text-primary mb-5">
        <span className="material-symbols-outlined text-3xl" aria-hidden="true">
          {icon}
        </span>
      </div>
      <h3 className="font-editorial text-2xl font-medium text-primary mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-on-surface-variant max-w-md mb-6 leading-relaxed">
          {description}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {actionLabel && onAction && (
          <Button variant="primary" onClick={onAction}>
            {actionLabel}
          </Button>
        )}
        {secondaryAction}
      </div>
    </div>
  );
}
