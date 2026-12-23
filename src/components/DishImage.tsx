// Dish photograph with graceful category-styled fallback (prevents broken image icons when a
// dish photo has not been added yet or fails to load on a weak mobile connection).

import { useState } from 'react';
import { CategoryIcon } from './categoryIcons';

export interface DishImageProps {
  src?: string;
  alt: string;
  categoryId?: string;
  className?: string;
  iconClassName?: string;
  loading?: 'lazy' | 'eager';
  /** Decorative placeholder label when shown inside a large hero banner. */
  showLabelOnFallback?: boolean;
}

export default function DishImage({
  src,
  alt,
  categoryId = '',
  className = 'size-full object-cover',
  iconClassName = 'size-10',
  loading = 'lazy',
  showLabelOnFallback = false,
}: DishImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  if (showImage) {
    return (
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        onError={() => setFailedSrc(src ?? null)}
        className={className}
      />
    );
  }

  return (
    <span
      className="flex size-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_30%_25%,#fcece8_0%,#ece9f4_65%,#e4e0ef_100%)] text-coral/65"
      aria-hidden={alt === '' ? true : undefined}
    >
      <span className="grid size-12 place-items-center rounded-2xl bg-card/75 shadow-sm ring-1 ring-coral/15">
        <CategoryIcon id={categoryId} className={iconClassName} />
      </span>
      {showLabelOnFallback && (
        <span className="max-w-[75%] truncate text-xs font-semibold text-muted">{alt}</span>
      )}
    </span>
  );
}
