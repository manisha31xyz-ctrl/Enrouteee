import { useState } from 'react';
import { Star } from 'lucide-react';

const STAR_SIZES = {
  sm: 'w-3.5 h-3.5',
  md: 'w-4 h-4',
  lg: 'w-6 h-6',
};

/**
 * Star rating display, or an interactive rating input when `onChange` is provided.
 * @param {{ value?: number, onChange?: Function, size?: 'sm'|'md'|'lg', showValue?: boolean, className?: string }} props
 */
export function StarRating({
  value = 0,
  onChange,
  size = 'md',
  showValue = false,
  className = '',
}) {
  const [hovered, setHovered] = useState(0);
  const interactive = typeof onChange === 'function';
  const active = hovered || Number(value) || 0;
  const starClass = STAR_SIZES[size] || STAR_SIZES.md;

  return (
    <div
      className={`flex items-center gap-0.5 ${className}`}
      role={interactive ? 'radiogroup' : undefined}
      aria-label={interactive ? 'Rating' : `Rated ${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= active;
        const starEl = (
          <Star className={`${starClass} ${filled ? 'fill-secondary text-secondary' : 'text-outline-variant'}`} />
        );
        return interactive ? (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            aria-label={`${star} star${star > 1 ? 's' : ''}`}
            className="p-1 rounded-lg hover:bg-surface-container-low transition-colors"
          >
            {starEl}
          </button>
        ) : (
          <span key={star}>{starEl}</span>
        );
      })}
      {showValue && (
        <span className="ml-1.5 text-sm font-semibold text-on-surface">
          {Number(value) ? Number(value).toFixed(1) : '—'}
        </span>
      )}
    </div>
  );
}
