import { Card } from './Card';

/**
 * Compact dashboard metric card.
 * @param {{
 *   label: string,
 *   value: React.ReactNode,
 *   icon?: string,
 *   hint?: string,
 *   tone?: 'default'|'lime'|'warning'|'error'|'success',
 *   className?: string,
 * }} props
 */
const TONES = {
  default: 'bg-brand-pill text-primary',
  lime: 'bg-secondary-container text-on-secondary-fixed',
  warning: 'bg-amber-100 text-amber-900',
  error: 'bg-error-container text-on-error-container',
  success: 'bg-tertiary-fixed text-on-tertiary-fixed',
};

export function StatCard({ label, value, icon, hint, tone = 'default', className = '' }) {
  return (
    <Card className={`flex items-start gap-4 ${className}`} padding="p-5">
      {icon && (
        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${TONES[tone] || TONES.default}`}>
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            {icon}
          </span>
        </div>
      )}
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{label}</p>
        <p className="font-editorial text-3xl font-medium text-primary leading-tight mt-0.5">{value}</p>
        {hint && <p className="text-xs text-on-surface-variant mt-0.5">{hint}</p>}
      </div>
    </Card>
  );
}

export default StatCard;
