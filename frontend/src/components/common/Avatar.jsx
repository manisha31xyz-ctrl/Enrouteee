import { useState } from 'react';

const SIZES = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-16 h-16 text-xl',
  xl: 'w-24 h-24 text-3xl',
};

const SHAPES = {
  circle: 'rounded-full',
  square: 'rounded-2xl',
};

function getInitials(name) {
  if (!name) return '?';
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/**
 * User avatar with initials fallback (used when avatarUrl is missing or fails to load).
 * @param {{ src?: string, name?: string, size?: 'sm'|'md'|'lg'|'xl', shape?: 'circle'|'square', className?: string }} props
 */
export function Avatar({ src, name, size = 'md', shape = 'circle', className = '' }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <div
      className={`${SIZES[size] || SIZES.md} ${SHAPES[shape] || SHAPES.circle} shrink-0 overflow-hidden bg-primary/10 text-primary font-bold flex items-center justify-center select-none ${className}`}
      aria-label={name || 'User avatar'}
      role="img"
    >
      {showImage ? (
        <img
          src={src}
          alt={name || 'User avatar'}
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </div>
  );
}
