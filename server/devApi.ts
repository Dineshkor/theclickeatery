// Local development only: serves /api/menu from `npm run dev` and `npm run preview`,
// saving to .data/ on this computer instead of the online storage.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname } from 'node:path';
import type { Plugin } from 'vite';
import { createMenuHandler, type MenuStore, type StoredPin } from './menuApi.ts';

interface Saved {
  hidden: string[];
  entries: Record<string, string>;
  photos: Record<string, string>;
  pin: StoredPin | null;
}

function createFileStore(path: string): MenuStore {
  const counters = new Map<string, { value: number; expires: number }>();

  function read(): Saved {
    try {
      const value = JSON.parse(readFileSync(path, 'utf8')) as Partial<Saved>;
      return {
        hidden: Array.isArray(value.hidden) ? value.hidden : [],
        entries: value.entries ?? {},
        photos: value.photos ?? {},
        pin: value.pin ?? null,
      };
    } catch {
      return { hidden: [], entries: {}, photos: {}, pin: null };
    }
  }

  function write(saved: Saved) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(saved));
  }

  function counter(key: string, windowSeconds: number) {
    let entry = counters.get(key);
    if (!entry || entry.expires < Date.now()) {
      entry = { value: 0, expires: Date.now() + windowSeconds * 1000 };
      counters.set(key, entry);
    }
    return entry;
  }

  return {
    async list() {
      return read().hidden;
    },
    async setHidden(itemId, hidden) {
      const saved = read();
      const ids = new Set(saved.hidden);
      if (hidden) ids.add(itemId);
      else ids.delete(itemId);
      write({ ...saved, hidden: [...ids] });
    },
    async listEntries() {
      return Object.values(read().entries);
    },
    async putEntry(id, value) {
      const saved = read();
      write({ ...saved, entries: { ...saved.entries, [id]: value } });
    },
    async removeEntry(id) {
      const saved = read();
      delete saved.entries[id];
      write(saved);
    },
    async getPhoto(id) {
      return read().photos[id] ?? null;
    },
    async putPhoto(id, data) {
      const saved = read();
      write({ ...saved, photos: { ...saved.photos, [id]: data } });
    },
    async removePhoto(id) {
      const saved = read();
      delete saved.photos[id];
      write(saved);
    },
    async getPin() {
      return read().pin;
    },
    async createPin(pin) {
      const saved = read();
      if (saved.pin !== null) return false;
      write({ ...saved, pin });
      return true;
    },
    async count(key, windowSeconds) {
      return ++counter(key, windowSeconds).value;
    },
    async uncount(key, windowSeconds) {
      counter(key, windowSeconds).value--;
    },
  };
}

export function devMenuApi(): Plugin {
  const handle = createMenuHandler(createFileStore('.data/menu.json'));

  async function middleware(req: IncomingMessage, res: ServerResponse, next: () => void) {
    if (req.url?.split('?')[0] !== '/api/menu') return next();
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const method = req.method ?? 'GET';
    const response = await handle(
      new Request(`http://localhost${req.url}`, {
        method,
        body: method === 'POST' ? Buffer.concat(chunks).toString('utf8') : undefined,
      }),
    );
    res.statusCode = response.status;
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.end(Buffer.from(await response.arrayBuffer()));
  }

  return {
    name: 'dev-menu-api',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
