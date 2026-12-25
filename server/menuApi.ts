// Server logic for /api/menu: hidden dishes, dishes and categories added by the owner, and the
// staff PIN. Runs on the server only. It imports only types from outside this file, so it
// resolves the same way on Vercel and in local development.

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { CustomCategory, CustomDish, LiveMenu } from '../src/domain/customTypes.js';

/** A salted scrypt hash. The PIN itself is never stored. */
export interface StoredPin {
  salt: string;
  hash: string;
}

export interface MenuStore {
  list(): Promise<string[]>;
  setHidden(itemId: string, hidden: boolean): Promise<void>;
  /** Everything the owner added, as stored JSON strings. */
  listEntries(): Promise<string[]>;
  putEntry(id: string, value: string): Promise<void>;
  removeEntry(id: string): Promise<void>;
  /** Photos are base64 JPEG, kept apart so the menu the phones keep polling stays small. */
  getPhoto(id: string): Promise<string | null>;
  putPhoto(id: string, data: string): Promise<void>;
  removePhoto(id: string): Promise<void>;
  getPin(): Promise<StoredPin | null>;
  /** Saves the PIN only if none exists. Returns false when one is already set. */
  createPin(pin: StoredPin): Promise<boolean>;
  /** Adds one to a counter that expires after `windowSeconds` and returns the new value. */
  count(key: string, windowSeconds: number): Promise<number>;
  /** Takes one back after a successful sign-in. */
  uncount(key: string, windowSeconds: number): Promise<void>;
}

// A 6-digit PIN is only safe because guesses are limited: per caller, and for everyone together
// so that changing network address does not help.
const CALLER_LIMIT = 10;
const CALLER_WINDOW_SECONDS = 15 * 60;
const TOTAL_LIMIT = 100;
const TOTAL_WINDOW_SECONDS = 24 * 60 * 60;

const HIDDEN_KEY = 'clickeatery:hidden-dishes';
const CUSTOM_KEY = 'clickeatery:custom-menu';
const PIN_KEY = 'clickeatery:admin-pin';
const ID = /^[a-z0-9-]{1,80}$/;
const PIN = /^\d{6}$/;
const ACTIONS = [
  'setup',
  'sign-in',
  'set',
  'add-dish',
  'add-category',
  'set-photo',
  'set-price',
  'delete-dish',
  'delete-category',
];
const PHOTO_ID = /^[a-f0-9]{16}$/;
const JPEG_DATA_URL = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/;
const PHOTO_MAX = 700_000;

const DISH_NAME_MAX = 60;
const CATEGORY_NAME_MAX = 40;
const DESCRIPTION_MAX = 200;
const PRICE_MAX = 100_000;

export function createRedisStore(url: string, token: string): MenuStore {
  async function command(...args: (string | number)[]): Promise<unknown> {
    const response = await fetch(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify(args),
    });
    const data = (await response.json()) as { result?: unknown; error?: string };
    if (!response.ok || data.error !== undefined) {
      throw new Error(`Redis command ${args[0]} failed with status ${response.status}`);
    }
    return data.result;
  }

  const counterKey = (key: string) => `clickeatery:attempts:${key}`;
  const photoKey = (id: string) => `clickeatery:photo:${id}`;
  const strings = (result: unknown) =>
    Array.isArray(result) ? result.filter((v): v is string => typeof v === 'string') : [];

  return {
    async list() {
      return strings(await command('SMEMBERS', HIDDEN_KEY));
    },
    async setHidden(itemId, hidden) {
      await command(hidden ? 'SADD' : 'SREM', HIDDEN_KEY, itemId);
    },
    async listEntries() {
      return strings(await command('HVALS', CUSTOM_KEY));
    },
    async putEntry(id, value) {
      await command('HSET', CUSTOM_KEY, id, value);
    },
    async removeEntry(id) {
      await command('HDEL', CUSTOM_KEY, id);
    },
    async getPhoto(id) {
      const result = await command('GET', photoKey(id));
      return typeof result === 'string' ? result : null;
    },
    async putPhoto(id, data) {
      await command('SET', photoKey(id), data);
    },
    async removePhoto(id) {
      await command('DEL', photoKey(id));
    },
    async getPin() {
      const result = await command('GET', PIN_KEY);
      return typeof result === 'string' ? (JSON.parse(result) as StoredPin) : null;
    },
    async createPin(pin) {
      return (await command('SET', PIN_KEY, JSON.stringify(pin), 'NX')) === 'OK';
    },
    async count(key, windowSeconds) {
      // Create the counter with its expiry first, so it can never be left without one.
      await command('SET', counterKey(key), 0, 'EX', windowSeconds, 'NX');
      return Number(await command('INCR', counterKey(key)));
    },
    async uncount(key, windowSeconds) {
      await command('SET', counterKey(key), 1, 'EX', windowSeconds, 'NX');
      await command('DECR', counterKey(key));
    },
  };
}

/** Reads the variables that the Vercel Redis (Upstash) integration adds to the project. */
export function storeFromEnv(env: Record<string, string | undefined>): MenuStore | null {
  const url = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? createRedisStore(url, token) : null;
}

function hashPin(pin: string, salt: string): Buffer {
  return scryptSync(pin, salt, 32);
}

function pinMatches(pin: string, stored: StoredPin): boolean {
  const actual = hashPin(pin, stored.salt);
  const expected = Buffer.from(stored.hash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}

/** One line of text with no control characters, or null if it is empty or too long. */
function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const text = value.replace(/[\p{Cc}\s]+/gu, ' ').trim();
  return text !== '' && text.length <= max ? text : null;
}

function newId(prefix: string, name: string): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return [prefix, slug, randomBytes(3).toString('hex')].filter(Boolean).join('-');
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

async function snapshot(store: MenuStore): Promise<LiveMenu> {
  const [hidden, entries] = await Promise.all([store.list(), store.listEntries()]);
  const menu: LiveMenu = { hidden, categories: [], dishes: [], prices: {} };
  for (const raw of entries) {
    const { kind, ...entry } = JSON.parse(raw) as { kind: string };
    if (kind === 'category') menu.categories.push(entry as CustomCategory);
    else if (kind === 'dish') menu.dishes.push(entry as CustomDish);
    else if (kind === 'price') {
      const { key, price } = entry as { key: string; price: number };
      menu.prices[key] = price;
    }
  }
  return menu;
}

function saveCategory(store: MenuStore, category: CustomCategory) {
  return store.putEntry(category.id, JSON.stringify({ kind: 'category', ...category }));
}

function saveDish(store: MenuStore, dish: CustomDish) {
  return store.putEntry(dish.id, JSON.stringify({ kind: 'dish', ...dish }));
}

/** The base64 part of an uploaded JPEG, or null if it is anything else or too large. */
function readPhoto(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > PHOTO_MAX) return null;
  const data = JPEG_DATA_URL.exec(value)?.[1];
  // Every JPEG file starts with these bytes.
  return data?.startsWith('/9j/') ? data : null;
}

/** Stores a photo under a new id, so a changed photo gets a new address and is never stale. */
async function savePhoto(store: MenuStore, data: string): Promise<string> {
  const id = randomBytes(8).toString('hex');
  await store.putPhoto(id, data);
  return id;
}

type Input = Record<string, unknown>;

const isPrice = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= PRICE_MAX;

/** A price of null puts the dish back to the price it had in the menu. */
interface PriceChange {
  variantId?: string;
  price: number | null;
}

/** Makes one change for a signed-in owner. Returns an error response, or null when it is done. */
async function apply(store: MenuStore, action: string, input: Input): Promise<Response | null> {
  const bad = () => json(400, { error: 'bad_request' });
  const isId = (value: unknown): value is string => typeof value === 'string' && ID.test(value);

  if (action === 'set') {
    if (!isId(input.itemId) || typeof input.hidden !== 'boolean') return bad();
    await store.setHidden(input.itemId, input.hidden);
  } else if (action === 'add-category') {
    const name = cleanText(input.name, CATEGORY_NAME_MAX);
    if (name === null) return bad();
    const { categories } = await snapshot(store);
    if (categories.some((c) => sameName(c.name, name))) return json(409, { error: 'duplicate_name' });
    await saveCategory(store, { id: newId('custom-cat', name), name, createdAt: Date.now() });
  } else if (action === 'add-dish') {
    const name = cleanText(input.name, DISH_NAME_MAX);
    const { price, dietary, categoryId, subcategoryId } = input;
    const description = input.description ? cleanText(input.description, DESCRIPTION_MAX) : undefined;
    const newCategory =
      input.newCategory === undefined ? undefined : cleanText(input.newCategory, CATEGORY_NAME_MAX);
    const photoData = input.photo === undefined ? undefined : readPhoto(input.photo);
    if (
      name === null ||
      description === null ||
      newCategory === null ||
      photoData === null ||
      !isPrice(price) ||
      (dietary !== 'veg' && dietary !== 'non-veg') ||
      (newCategory === undefined && !isId(categoryId)) ||
      (subcategoryId !== undefined && !isId(subcategoryId))
    ) {
      return bad();
    }
    const { categories, dishes } = await snapshot(store);
    if (dishes.some((d) => sameName(d.name, name))) return json(409, { error: 'duplicate_name' });

    let target = categoryId as string;
    if (newCategory !== undefined) {
      const existing = categories.find((c) => sameName(c.name, newCategory));
      target = existing?.id ?? newId('custom-cat', newCategory);
      if (!existing) await saveCategory(store, { id: target, name: newCategory, createdAt: Date.now() });
    }
    const dish: CustomDish = {
      id: newId('custom', name),
      name,
      price,
      categoryId: target,
      subcategoryId: newCategory === undefined ? (subcategoryId as string | undefined) : undefined,
      dietary,
      description,
      // Saved before the dish, so a dish never points at a missing photo.
      photo: photoData === undefined ? undefined : await savePhoto(store, photoData),
      createdAt: Date.now(),
    };
    await saveDish(store, dish);
  } else if (action === 'set-photo') {
    const data = readPhoto(input.photo);
    const { dishes } = await snapshot(store);
    const dish = dishes.find((d) => d.id === input.itemId);
    if (!dish || data === null) return bad();
    await saveDish(store, { ...dish, photo: await savePhoto(store, data) });
    if (dish.photo) await store.removePhoto(dish.photo);
  } else if (action === 'set-price') {
    const { itemId, changes } = input;
    const isChange = (value: unknown): value is PriceChange => {
      if (typeof value !== 'object' || value === null) return false;
      const { variantId, price } = value as Input;
      return (variantId === undefined || isId(variantId)) && (price === null || isPrice(price));
    };
    if (!isId(itemId) || !Array.isArray(changes) || changes.length > 20 || !changes.every(isChange)) {
      return bad();
    }
    for (const { variantId, price } of changes) {
      const key = variantId === undefined ? itemId : `${itemId}/${variantId}`;
      if (price === null) await store.removeEntry(`price:${key}`);
      else await store.putEntry(`price:${key}`, JSON.stringify({ kind: 'price', key, price }));
    }
  } else if (action === 'delete-dish') {
    const { dishes } = await snapshot(store);
    const dish = dishes.find((d) => d.id === input.itemId);
    if (!dish) return bad();
    await store.removeEntry(dish.id);
    await store.removeEntry(`price:${dish.id}`);
    await store.setHidden(dish.id, false);
    if (dish.photo) await store.removePhoto(dish.photo);
  } else if (action === 'delete-category') {
    const { categories, dishes } = await snapshot(store);
    const category = categories.find((c) => c.id === input.categoryId);
    if (!category) return bad();
    if (dishes.some((d) => d.categoryId === category.id)) {
      return json(409, { error: 'category_not_empty' });
    }
    await store.removeEntry(category.id);
  }
  return null;
}

async function photoResponse(store: MenuStore, id: string): Promise<Response> {
  const data = PHOTO_ID.test(id) ? await store.getPhoto(id) : null;
  if (data === null) return json(404, { error: 'not_found' });
  return new Response(new Uint8Array(Buffer.from(data, 'base64')), {
    headers: {
      'content-type': 'image/jpeg',
      // A photo never changes under the same id, so phones and Vercel's CDN can keep it.
      'cache-control': 'public, max-age=31536000, s-maxage=31536000, immutable',
      'x-content-type-options': 'nosniff',
    },
  });
}

/**
 * GET returns { hidden, categories, dishes, prices }, which the customer menu reads.
 * GET ?photo=<id> returns that dish photo.
 * POST takes { action, pin, ... }:
 *   status                              -> { pinSet } (no PIN needed)
 *   setup                               first visit only
 *   sign-in
 *   set { itemId, hidden }              switch one dish off or on
 *   add-dish { name, price, dietary, description?, photo?, categoryId, subcategoryId? | newCategory }
 *   set-photo { itemId, photo }         added dishes only; photo is a JPEG data URL
 *   add-category { name }
 *   set-price { itemId, changes: [{ variantId?, price | null }] }
 *   delete-dish { itemId }              added dishes only
 *   delete-category { categoryId }      added, empty categories only
 * Everything but status returns the same data as GET.
 */
export function createMenuHandler(store: MenuStore | null) {
  return async function handle(request: Request): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'POST') {
      return json(405, { error: 'method_not_allowed' });
    }
    if (store === null) return json(503, { error: 'storage_not_connected' });

    try {
      if (request.method === 'GET') {
        const photoId = new URL(request.url).searchParams.get('photo');
        return photoId === null ? json(200, await snapshot(store)) : await photoResponse(store, photoId);
      }

      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return json(400, { error: 'bad_request' });
      }
      const input = (typeof body === 'object' && body !== null ? body : {}) as Input;
      const { action, pin } = input;

      if (action === 'status') return json(200, { pinSet: (await store.getPin()) !== null });
      if (typeof action !== 'string' || !ACTIONS.includes(action)) {
        return json(400, { error: 'bad_request' });
      }
      if (typeof pin !== 'string' || !PIN.test(pin)) return json(400, { error: 'pin_format' });

      if (action === 'setup') {
        const salt = randomBytes(16).toString('hex');
        const created = await store.createPin({ salt, hash: hashPin(pin, salt).toString('hex') });
        if (!created) return json(409, { error: 'pin_already_set' });
        return json(200, await snapshot(store));
      }

      // Vercel overwrites x-forwarded-for, so a caller cannot choose this value there.
      const caller = `caller:${request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown'}`;
      // Counted before checking, so many guesses sent at once cannot slip past the limit.
      if ((await store.count(caller, CALLER_WINDOW_SECONDS)) > CALLER_LIMIT) {
        return json(429, { error: 'too_many_attempts' });
      }
      if ((await store.count('total', TOTAL_WINDOW_SECONDS)) > TOTAL_LIMIT) {
        return json(429, { error: 'locked_today' });
      }
      const stored = await store.getPin();
      if (stored === null) return json(409, { error: 'pin_not_set' });
      if (!pinMatches(pin, stored)) return json(401, { error: 'wrong_pin' });
      await store.uncount(caller, CALLER_WINDOW_SECONDS);
      await store.uncount('total', TOTAL_WINDOW_SECONDS);

      return (await apply(store, action, input)) ?? json(200, await snapshot(store));
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'Menu storage failed');
      return json(502, { error: 'storage_error' });
    }
  };
}
