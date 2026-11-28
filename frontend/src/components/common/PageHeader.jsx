/**
 * Consistent page header with an editorial title, optional eyebrow, description and actions.
 * @param {{ title: string, eyebrow?: string, description?: string, icon?: string, actions?: React.ReactNode, className?: string }} props
 */
export function PageHeader({ title, eyebrow, description, icon, actions, className = '' }) {
  return (
    <div className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8 ${className}`}>
      <div className="max-w-2xl">
        {eyebrow && (
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary mb-2">
            {icon && (
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {icon}
              </span>
            )}
            {eyebrow}
          </div>
        )}
        <h1 className="font-editorial text-3xl md:text-4xl font-medium text-primary tracking-tight">
          {title}
        </h1>
        {description && (
          <p className="text-sm md:text-base text-on-surface-variant leading-relaxed mt-2">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
    </div>
  );
}

export default PageHeader;
