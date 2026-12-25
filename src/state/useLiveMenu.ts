// The owner's live changes (hidden, added dishes and categories), as seen by a customer's phone.
// The last known copy is cached, so it applies at once on reload, including to the saved cart.
// If it can't be loaded, the menu stays usable with the cached (or config) menu.

import { useEffect, useState } from 'react';
import { EMPTY_LIVE_MENU, parseLiveMenu } from '../domain/customMenu';
import type { LiveMenu } from '../domain/customTypes';

export const LIVE_MENU_STORAGE_KEY = 'clickeatery.liveMenu.v1';
const REFRESH_MS = 20_000;

function readCache(): LiveMenu {
  try {
    const cached = window.localStorage.getItem(LIVE_MENU_STORAGE_KEY);
    return parseLiveMenu(JSON.parse(cached ?? 'null')) ?? EMPTY_LIVE_MENU;
  } catch {
    return EMPTY_LIVE_MENU;
  }
}

async function fetchLiveMenu(): Promise<LiveMenu | null> {
  try {
    const response = await fetch('/api/menu', { cache: 'no-store' });
    return response.ok ? parseLiveMenu(await response.json()) : null;
  } catch {
    return null;
  }
}

export function useLiveMenu(): LiveMenu {
  const [menu, setMenu] = useState(readCache);

  useEffect(() => {
    let active = true;

    async function refresh() {
      const next = await fetchLiveMenu();
      if (!active || next === null) return;
      try {
        window.localStorage.setItem(LIVE_MENU_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage unavailable: the changes still apply for this visit.
      }
      setMenu((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next));
    }

    function refreshIfVisible() {
      if (document.visibilityState === 'visible') void refresh();
    }

    void refresh();
    const timer = window.setInterval(refreshIfVisible, REFRESH_MS);
    document.addEventListener('visibilitychange', refreshIfVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfVisible);
    };
  }, []);

  return menu;
}
