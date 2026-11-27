export function Loader({ label = 'Loading...', fullPage = false }) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-12" role="status" aria-live="polite">
      <div className="w-10 h-10 rounded-full border-3 border-primary/20 border-t-primary animate-spin" />
      {label && <p className="text-sm font-medium text-on-surface-variant">{label}</p>}
    </div>
  );

  if (fullPage) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center w-full">
        {content}
      </div>
    );
  }

  return content;
}

export function RideCardSkeleton() {
  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-brand-border p-6 animate-pulse">
      <div className="flex flex-col md:flex-row justify-between gap-4">
        <div className="flex-1 space-y-3">
          <div className="h-4 w-32 bg-surface-container rounded" />
          <div className="h-6 w-3/4 bg-surface-container rounded" />
          <div className="h-4 w-1/2 bg-surface-container-low rounded" />
        </div>
        <div className="flex flex-col items-end justify-between gap-2">
          <div className="h-7 w-20 bg-surface-container rounded" />
          <div className="h-9 w-28 bg-surface-container-low rounded-full" />
        </div>
      </div>
    </div>
  );
}
