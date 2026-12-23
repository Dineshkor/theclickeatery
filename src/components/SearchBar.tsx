// Soft rounded pill search bar with optional filter toggle matching the mobile reference UI.

import { useId, useRef } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';

export interface SearchBarProps {
  value: string;
  onChange: (v: string) => void;
  onToggleFilters?: () => void;
  filtersOpen?: boolean;
  activeFilterCount?: number;
}

export default function SearchBar({
  value,
  onChange,
  onToggleFilters,
  filtersOpen = false,
  activeFilterCount = 0,
}: SearchBarProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  function clear() {
    onChange('');
    inputRef.current?.focus();
  }

  return (
    <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-1">
        <label htmlFor={inputId} className="sr-only">
          Search dishes
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Search for a dish..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-12 w-full rounded-2xl border border-line/80 bg-card py-2.5 pr-11 pl-11 text-base text-ink shadow-card placeholder:text-muted/90 transition-all duration-200 hover:border-coral/40 focus:border-coral focus:ring-2 focus:ring-coral/15 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
        />
        {value !== '' && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={clear}
            className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-paper hover:text-ink"
          >
            <X aria-hidden="true" className="size-4.5" />
          </button>
        )}
      </div>

      {onToggleFilters && (
        <button
          type="button"
          onClick={onToggleFilters}
          aria-label="Filter dishes"
          aria-expanded={filtersOpen}
          className={`relative grid size-12 shrink-0 place-items-center rounded-2xl border shadow-card transition-colors duration-150 ${
            filtersOpen || activeFilterCount > 0
              ? 'border-coral bg-coral text-white'
              : 'border-line/80 bg-card text-coral hover:bg-coral-soft'
          }`}
        >
          <SlidersHorizontal aria-hidden="true" className="size-5" />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-bold text-white tabular-nums ring-2 ring-paper">
              {activeFilterCount}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
