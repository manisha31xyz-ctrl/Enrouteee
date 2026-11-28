/**
 * Generic skeleton building blocks for loading states.
 * `Skeleton` renders a single shimmering block; `SkeletonList` repeats a card-shaped block.
 */
export function Skeleton({ className = 'h-4 w-full' }) {
  return <div className={`animate-pulse bg-surface-container rounded ${className}`} aria-hidden="true" />;
}

export function SkeletonCard({ lines = 3, className = '' }) {
  return (
    <div className={`bg-surface-container-lowest rounded-2xl border border-brand-border p-6 animate-pulse ${className}`}>
      <div className="h-5 w-1/3 bg-surface-container rounded mb-4" />
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="h-4 bg-surface-container-low rounded mb-2"
          style={{ width: `${90 - i * 12}%` }}
        />
      ))}
    </div>
  );
}

export function SkeletonList({ count = 3, lines = 3, className = 'space-y-4' }) {
  return (
    <div className={className} role="status" aria-live="polite" aria-label="Loading content">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} lines={lines} />
      ))}
    </div>
  );
}

export default Skeleton;
