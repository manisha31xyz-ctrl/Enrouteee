export function Card({ children, className = '', padding = 'p-6', ...props }) {
  return (
    <div
      className={`bg-surface-container-lowest rounded-2xl border border-brand-border/80 shadow-card ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
