// The first screen: header, category chips, search and the full menu (Req 1.1, 3.1 to 3.8).
// All restaurant data comes from Restaurant_Config via OrderContext.

import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import CartBar from '../components/CartBar';
import CartSheet from '../components/CartSheet';
import CategoryNav from '../components/CategoryNav';
import { MountainArt, OrnamentRule } from '../components/decor';
import Header from '../components/Header';
import MenuSection from '../components/MenuSection';
import OptionsSheet from '../components/OptionsSheet';
import SearchBar from '../components/SearchBar';
import Tagline from '../components/Tagline';
import { filterMenu } from '../domain/menu';
import type { MenuItem } from '../domain/types';
import { useOrder } from '../state/OrderContext';

export default function MenuPage() {
  const { config } = useOrder();
  const [query, setQuery] = useState('');
  const [optionsItem, setOptionsItem] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // Checkout's Back button navigates here with { openCart: true } (Req 6.10).
  // Clear that state afterwards so a refresh does not reopen the sheet.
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

  const filtered = useMemo(() => filterMenu(config.menu, query), [config.menu, query]);
  const trimmed = query.trim();
  const noResults = trimmed !== '' && filtered.length === 0;

  return (
    <div className="min-h-dvh">
      <Header />
      <CategoryNav categories={filtered} />

      <main className="mx-auto max-w-2xl px-4 pt-5 pb-4">
        <SearchBar value={query} onChange={setQuery} />

        <div role="status" aria-live="polite">
          {noResults && (
            <div className="mt-8 rounded-2xl border border-line bg-card px-4 py-8 text-center shadow-card">
              <p className="font-serif text-lg font-semibold break-words text-ink">No dishes found for “{trimmed}”</p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-forest bg-card px-5 font-bold text-forest transition-colors duration-200 hover:bg-forest hover:text-white"
              >
                Clear search
              </button>
            </div>
          )}
        </div>

        {filtered.map((category, index) => (
          <MenuSection key={category.id} category={category} onChooseOptions={setOptionsItem} index={index} />
        ))}
      </main>

      {/* Closing flourish, from config only. pb-36 (144px) clears the floating cart bar:
          64px bar + max(12px, safe-area inset, about 34px on iPhones) + breathing room. */}
      <footer className="mx-auto max-w-2xl px-4 pt-8 pb-36 text-center">
        <OrnamentRule className="mx-auto w-48 text-brass" />
        <MountainArt className="mx-auto mt-6 h-12 w-26 text-brass" />
        <p className="mt-3 font-serif text-lg font-semibold text-forest">{config.name}</p>
        {/* Muted on paper, 7.4:1. */}
        <Tagline tagline={config.tagline} className="mt-2 text-muted" />
      </footer>

      <OptionsSheet item={optionsItem} onClose={() => setOptionsItem(null)} />
      <CartBar onOpen={() => setCartOpen(true)} />
      <CartSheet open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}
