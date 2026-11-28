/**
 * Accessible tab bar. Controlled via `value` / `onChange`.
 * @param {{
 *   tabs: Array<{ id: string, label: string, icon?: string, count?: number }>,
 *   value: string,
 *   onChange: (id: string) => void,
 *   className?: string,
 * }} props
 */
export function Tabs({ tabs, value, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      aria-label="Sections"
      className={`flex items-center gap-1 overflow-x-auto border-b border-brand-border ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-2 whitespace-nowrap px-4 py-3 text-sm font-semibold border-b-2 -mb-px transition-colors ${
              active
                ? 'border-primary text-primary'
                : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {tab.icon && (
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {tab.icon}
              </span>
            )}
            {tab.label}
            {typeof tab.count === 'number' && (
              <span
                className={`ml-0.5 inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold ${
                  active ? 'bg-secondary-container text-on-secondary-fixed' : 'bg-surface-container-high text-on-surface-variant'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
