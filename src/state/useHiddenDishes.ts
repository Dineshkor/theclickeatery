// The list of hidden dishes, as seen by a customer's phone.
// The last known list is cached, so hidden dishes don't flash up while it reloads.
// If the list can't be loaded, the menu stays usable with the cached (or full) menu.

import { useEffect, useState } from 'react';

export const HIDDEN_STORAGE_KEY = 'clickeatery.hidden.v1';
const REFRESH_MS = 20_000;

function toIds(value: unknown): string[] | null {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : null;
}

function readCache(): string[] {
  try {
    return toIds(JSON.parse(window.localStorage.getItem(HIDDEN_STORAGE_KEY) ?? '[]')) ?? [];
  } catch {
    return [];
  }
}

async function fetchHidden(): Promise<string[] | null> {
  try {
    const response = await fetch('/api/menu', { cache: 'no-store' });
    if (!response.ok) return null;
    return toIds(((await response.json()) as { hidden?: unknown }).hidden);
  } catch {
    return null;
  }
}

export function useHiddenDishes(): ReadonlySet<string> {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set(readCache()));

  useEffect(() => {
    let active = true;

    async function refresh() {
      const ids = await fetchHidden();
      if (!active || ids === null) return;
      try {
        window.localStorage.setItem(HIDDEN_STORAGE_KEY, JSON.stringify(ids));
      } catch {
        // Storage unavailable: the list still applies for this visit.
      }
      setHidden((previous) =>
        previous.size === ids.length && ids.every((id) => previous.has(id)) ? previous : new Set(ids),
      );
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

  return hidden;
}
