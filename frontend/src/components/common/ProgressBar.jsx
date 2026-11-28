/**
 * Horizontal progress bar for scores / percentages (0–100 scale).
 * @param {{ value?: number, max?: number, tone?: 'primary'|'lime'|'warning'|'error'|'success', label?: string, showValue?: boolean, className?: string }} props
 */
const TONES = {
  primary: 'bg-primary',
  lime: 'bg-secondary',
  success: 'bg-tertiary',
  warning: 'bg-amber-500',
  error: 'bg-error',
};

export function ProgressBar({
  value = 0,
  max = 100,
  tone = 'primary',
  label,
  showValue = false,
  className = '',
}) {
  const pct = Math.max(0, Math.min(100, (Number(value) / (max || 100)) * 100));
  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="flex items-center justify-between mb-1.5">
          {label && <span className="text-xs font-semibold text-on-surface-variant">{label}</span>}
          {showValue && <span className="text-xs font-bold text-on-surface">{Math.round(Number(value))}</span>}
        </div>
      )}
      <div className="h-2 rounded-full bg-surface-container-high overflow-hidden" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
        <div className={`h-full rounded-full transition-all ${TONES[tone] || TONES.primary}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default ProgressBar;
