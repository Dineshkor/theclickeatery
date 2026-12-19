// Labelled dish search with a clear button (Req 3.7). MenuPage filters the menu and shows the
// "No dishes found" message (Req 3.8).

import { useId, useRef } from 'react';
import { Search, X } from 'lucide-react';

export default function SearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  function clear() {
    onChange('');
    inputRef.current?.focus();
  }

  return (
    <div className="relative">
      {/* Visually hidden: the field also has a search icon and a placeholder. */}
      <label htmlFor={inputId} className="sr-only">
        Search dishes
      </label>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-muted"
      />
      <input
        ref={inputRef}
        id={inputId}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder="Search dishes"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-12 w-full rounded-2xl border border-line bg-card py-2.5 pr-12 pl-12 text-base text-ink shadow-card placeholder:text-muted transition-colors duration-200 hover:border-forest/50 focus:border-forest focus:outline-2 focus:outline-offset-0 focus:outline-forest [&::-webkit-search-cancel-button]:appearance-none"
      />
      {value !== '' && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={clear}
          className="absolute top-1/2 right-0.5 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted transition-colors duration-200 hover:bg-paper-deep hover:text-ink"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
