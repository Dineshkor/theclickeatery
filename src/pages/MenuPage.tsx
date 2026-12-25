// First screen: clean mobile header, search + quick filters, category strip with thumbnails,
// and 2-column food card grid. All restaurant data comes from Restaurant_Config via OrderContext.

import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import CartBar from '../components/CartBar';
import CartSheet from '../components/CartSheet';
import CategoryNav, { type CategoryNavItem } from '../components/CategoryNav';
import Header from '../components/Header';
import MenuSection from '../components/MenuSection';
import OptionsSheet from '../components/OptionsSheet';
import SearchBar from '../components/SearchBar';
import Tagline from '../components/Tagline';
import UnavailableNotice from '../components/UnavailableNotice';
import { filterMenu } from '../domain/menu';
import type { Category, MenuItem } from '../domain/types';
import { useOrder } from '../state/OrderContext';

type DietaryFilter = 'all' | 'veg' | 'non-veg';
type PriceFilter = 'all' | 'under-150' | 'under-300';

function variantMatchesDietary(name: string, id: string, dietary: DietaryFilter): boolean {
  if (dietary === 'all') return true;
  const isNonVeg = /\b(chicken|fish|mutton|egg|prawn|meat)\b/i.test(`${id} ${name}`);
  return dietary === 'non-veg' ? isNonVeg : !isNonVeg;
}

function itemMinPriceForDietary(item: MenuItem, dietary: DietaryFilter): number {
  const variants = item.variants ?? [];
  const priced = variants.filter((v) => v.price !== undefined);
  if (priced.length > 0 && priced.length === variants.length) {
    const scoped =
      item.dietary === 'both'
        ? priced.filter((v) => variantMatchesDietary(v.name, v.id, dietary))
        : priced;
    const pool = scoped.length > 0 ? scoped : priced;
    return Math.min(...pool.map((v) => v.price!));
  }
  return item.basePrice ?? 0;
}

function applyExtraFilters(menu: Category[], dietary: DietaryFilter, price: PriceFilter): Category[] {
  if (dietary === 'all' && price === 'all') return menu;

  const matches = (item: MenuItem) => {
    if (dietary === 'veg' && item.dietary && item.dietary !== 'veg' && item.dietary !== 'both') {
      return false;
    }
    if (dietary === 'non-veg' && item.dietary && item.dietary !== 'non-veg' && item.dietary !== 'both') {
      return false;
    }
    const min = itemMinPriceForDietary(item, dietary);
    if (price === 'under-150' && min > 150) return false;
    if (price === 'under-300' && min > 300) return false;
    return true;
  };

  const result: Category[] = [];
  for (const cat of menu) {
    const keptItems = (cat.items ?? []).filter(matches);
    const keptSubs = (cat.subcategories ?? [])
      .map((s) => ({ ...s, items: s.items.filter(matches) }))
      .filter((s) => s.items.length > 0);
    if (keptItems.length === 0 && keptSubs.length === 0) continue;
    const next: Category = { ...cat };
    if (keptItems.length > 0) next.items = keptItems;
    else delete next.items;
    if (keptSubs.length > 0) next.subcategories = keptSubs;
    else delete next.subcategories;
    result.push(next);
  }
  return result;
}

function toNavItems(categories: Category[]): CategoryNavItem[] {
  return categories.map((cat) => {
    const allItems = [
      ...(cat.items ?? []),
      ...(cat.subcategories ?? []).flatMap((s) => s.items),
    ];
    return {
      id: cat.id,
      name: cat.name,
      image: allItems.find((i) => i.image)?.image,
      count: allItems.length,
    };
  });
}

export default function MenuPage() {
  const { config, availableMenu, removeUnavailable } = useOrder();
  useEffect(() => removeUnavailable(), [removeUnavailable]);
  const [query, setQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [dietary, setDietary] = useState<DietaryFilter>('all');
  const [price, setPrice] = useState<PriceFilter>('all');
  const [optionsItem, setOptionsItem] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const openCartRequested = (location.state as { openCart?: unknown } | null)?.openCart === true;
  useEffect(() => {
    if (!openCartRequested) return;
    setCartOpen(true);
    navigate(
      { pathname: location.pathname, search: location.search, hash: location.hash },
      { replace: true, state: null },
    );
  }, [openCartRequested, navigate, location.pathname, location.search, location.hash]);

  const searched = useMemo(() => filterMenu(availableMenu, query), [availableMenu, query]);
  const filtered = useMemo(
    () => applyExtraFilters(searched, dietary, price),
    [searched, dietary, price],
  );
  const navItems = useMemo(() => toNavItems(filtered), [filtered]);

  const trimmed = query.trim();
  const activeFilterCount = (dietary !== 'all' ? 1 : 0) + (price !== 'all' ? 1 : 0);
  const noResults = (trimmed !== '' || activeFilterCount > 0) && filtered.length === 0;

  function resetAllFilters() {
    setQuery('');
    setDietary('all');
    setPrice('all');
  }

  return (
    <div className="min-h-dvh bg-paper">
      <Header />

      <div className="mx-auto w-full max-w-5xl px-4 pt-2 pb-1 sm:px-6">
        <UnavailableNotice className="mb-2.5" />
        <SearchBar
          value={query}
          onChange={setQuery}
          onToggleFilters={() => setFiltersOpen((prev) => !prev)}
          filtersOpen={filtersOpen}
          activeFilterCount={activeFilterCount}
        />

        {filtersOpen && (
          <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-2xl border border-line/80 bg-card p-3 shadow-card motion-safe:animate-fade-up">
            {(
              [
                ['all', 'All'],
                ['veg', 'Veg'],
                ['non-veg', 'Non-Veg'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setDietary(val)}
                aria-pressed={dietary === val}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors ${
                  dietary === val
                    ? 'bg-coral text-white'
                    : 'bg-paper text-ink hover:bg-paper-deep'
                }`}
              >
                {val === 'veg' && (
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full ${dietary === val ? 'bg-white' : 'bg-veg'}`}
                  />
                )}
                {val === 'non-veg' && (
                  <span
                    aria-hidden="true"
                    className={`size-2 rounded-full ${dietary === val ? 'bg-white' : 'bg-nonveg'}`}
                  />
                )}
                {label}
              </button>
            ))}

            <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-line" />

            {(
              [
                ['under-150', 'Under ₹150'],
                ['under-300', 'Under ₹300'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPrice(price === val ? 'all' : val)}
                aria-pressed={price === val}
                className={`inline-flex min-h-9 items-center rounded-full px-3.5 text-xs font-bold transition-colors ${
                  price === val
                    ? 'bg-coral text-white'
                    : 'bg-paper text-ink hover:bg-paper-deep'
                }`}
              >
                {label}
              </button>
            ))}

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setDietary('all');
                  setPrice('all');
                }}
                className="ml-auto text-xs font-bold text-coral hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        )}
      </div>

      <CategoryNav categories={navItems} />

      <main className="mx-auto max-w-5xl px-4 pt-1 pb-4 sm:px-6">
        <div role="status" aria-live="polite">
          {noResults && (
            <div className="mt-8 rounded-3xl border border-line/80 bg-card px-4 py-10 text-center shadow-card">
              <p className="text-lg font-bold break-words text-ink">
                {trimmed !== '' ? `No dishes found for “${trimmed}”` : 'No dishes match these filters'}
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-coral bg-card px-5 text-sm font-bold text-coral transition-colors duration-150 hover:bg-coral hover:text-white"
              >
                {trimmed !== '' ? 'Clear search' : 'Clear filters'}
              </button>
            </div>
          )}
        </div>

        {filtered.map((category, index) => (
          <MenuSection
            key={category.id}
            category={category}
            onChooseOptions={setOptionsItem}
            index={index}
          />
        ))}
      </main>

      <footer className="mx-auto max-w-5xl px-4 pt-10 pb-36 text-center sm:px-6">
        <div className="mx-auto h-px w-24 bg-line" />
        <p className="mt-4 font-display text-lg font-semibold text-ink">{config.name}</p>
        <Tagline tagline={config.tagline} className="mt-1.5 text-muted" />
      </footer>

      <OptionsSheet item={optionsItem} onClose={() => setOptionsItem(null)} />
      <CartBar onOpen={() => setCartOpen(true)} />
      <CartSheet open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
