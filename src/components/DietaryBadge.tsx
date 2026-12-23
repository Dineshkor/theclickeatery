// Authentic Indian vegetarian / non-vegetarian square dot mark (accessible with sr-only label).

import type { MenuItem } from '../domain/types';

export default function DietaryBadge({
  dietary,
  size = 'sm',
  showLabel = false,
}: {
  dietary?: MenuItem['dietary'];
  size?: 'sm' | 'md';
  showLabel?: boolean;
}) {
  if (!dietary) return null;

  if (dietary === 'both') {
    return (
      <span className="inline-flex items-center gap-1" title="Veg & Non-Veg options">
        <span aria-hidden="true" className="inline-flex items-center gap-0.5">
          <span
            className={`grid place-items-center rounded-[3px] border border-veg bg-card ${size === 'md' ? 'size-4' : 'size-3.5'}`}
          >
            <span className={`rounded-full bg-veg ${size === 'md' ? 'size-2' : 'size-1.5'}`} />
          </span>
          <span
            className={`grid place-items-center rounded-[3px] border border-nonveg bg-card ${size === 'md' ? 'size-4' : 'size-3.5'}`}
          >
            <span className={`rounded-full bg-nonveg ${size === 'md' ? 'size-2' : 'size-1.5'}`} />
          </span>
        </span>
        {showLabel ? (
          <span className="text-xs font-semibold text-muted">Veg / Non-Veg</span>
        ) : (
          <span className="sr-only">Veg or Non-Veg</span>
        )}
      </span>
    );
  }

  const isVeg = dietary === 'veg';
  const label = isVeg ? 'Vegetarian' : 'Non-Vegetarian';

  return (
    <span className="inline-flex items-center gap-1.5" title={label}>
      <span
        aria-hidden="true"
        className={`grid shrink-0 place-items-center rounded-[3px] border bg-card ${
          isVeg ? 'border-veg' : 'border-nonveg'
        } ${size === 'md' ? 'size-4' : 'size-3.5'}`}
      >
        <span
          className={`rounded-full ${isVeg ? 'bg-veg' : 'bg-nonveg'} ${
            size === 'md' ? 'size-2' : 'size-1.5'
          }`}
        />
      </span>
      {showLabel ? (
        <span className={`text-xs font-semibold ${isVeg ? 'text-veg' : 'text-nonveg'}`}>
          {isVeg ? 'Veg' : 'Non-Veg'}
        </span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  );
}
