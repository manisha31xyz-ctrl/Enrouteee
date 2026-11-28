import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Pagination control for paged backend endpoints (Spring `Page<T>`).
 * Renders nothing when there is a single page.
 * @param {{
 *   page: number,        // zero-based current page index
 *   totalPages: number,
 *   totalElements?: number,
 *   onPageChange: (page: number) => void,
 *   className?: string,
 * }} props
 */
export function Pagination({ page = 0, totalPages = 1, totalElements, onPageChange, className = '' }) {
  if (!totalPages || totalPages <= 1) return null;
  const current = page + 1;

  return (
    <nav
      className={`flex items-center justify-between gap-4 pt-6 ${className}`}
      aria-label="Pagination"
    >
      <p className="text-sm text-on-surface-variant">
        Page <span className="font-semibold text-on-surface">{current}</span> of {totalPages}
        {typeof totalElements === 'number' && (
          <span className="hidden sm:inline"> · {totalElements} total</span>
        )}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 0}
          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-sm font-semibold border border-brand-border text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Prev
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages - 1}
          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-sm font-semibold border border-brand-border text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
}

export default Pagination;
