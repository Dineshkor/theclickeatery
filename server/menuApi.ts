// Server logic for /api/menu: which dishes are hidden from customers, and the staff PIN.
// Runs on the server only, never in the browser. Kept in one file with no local imports
// so it resolves the same way on Vercel and in local development.

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/** A salted scrypt hash. The PIN itself is never stored. */
export interface StoredPin {
  salt: string;
  hash: string;
}

export interface MenuStore {
  list(): Promise<string[]>;
  setHidden(itemId: string, hidden: boolean): Promise<void>;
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
const PIN_KEY = 'clickeatery:admin-pin';
const ITEM_ID = /^[a-z0-9-]{1,80}$/;
const PIN = /^\d{6}$/;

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

  return {
    async list() {
      const result = await command('SMEMBERS', HIDDEN_KEY);
      return Array.isArray(result) ? result.filter((id): id is string => typeof id === 'string') : [];
    },
    async setHidden(itemId, hidden) {
      await command(hidden ? 'SADD' : 'SREM', HIDDEN_KEY, itemId);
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

/**
 * GET                                              -> { hidden }   the customer menu reads this
 * POST { action: 'status' }                        -> { pinSet }
 * POST { action: 'setup', pin }                    -> { hidden }   first visit only
 * POST { action: 'sign-in', pin }                  -> { hidden }
 * POST { action: 'set', pin, itemId, hidden }      -> { hidden }   switch one dish off or on
 */
export function createMenuHandler(store: MenuStore | null) {
  return async function handle(request: Request): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'POST') {
      return json(405, { error: 'method_not_allowed' });
    }
    if (store === null) return json(503, { error: 'storage_not_connected' });

    try {
      if (request.method === 'GET') return json(200, { hidden: await store.list() });

      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return json(400, { error: 'bad_request' });
      }
      const input = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
      const { action, pin, itemId, hidden } = input;

      if (action === 'status') return json(200, { pinSet: (await store.getPin()) !== null });
      if (action !== 'setup' && action !== 'sign-in' && action !== 'set') {
        return json(400, { error: 'bad_request' });
      }
      if (typeof pin !== 'string' || !PIN.test(pin)) return json(400, { error: 'pin_format' });

      if (action === 'setup') {
        const salt = randomBytes(16).toString('hex');
        const created = await store.createPin({ salt, hash: hashPin(pin, salt).toString('hex') });
        if (!created) return json(409, { error: 'pin_already_set' });
        return json(200, { hidden: await store.list() });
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

      if (action === 'set') {
        if (typeof itemId !== 'string' || !ITEM_ID.test(itemId) || typeof hidden !== 'boolean') {
          return json(400, { error: 'bad_request' });
        }
        await store.setHidden(itemId, hidden);
      }
      return json(200, { hidden: await store.list() });
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'Menu storage failed');
      return json(502, { error: 'storage_error' });
    }
  };
}
