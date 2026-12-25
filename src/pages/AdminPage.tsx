// Staff page at /admin: switch dishes off when they run out and on again when they are back.
// Not linked from any customer screen. The PIN is checked on the server.

import { useEffect, useId, useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import DishImage from '../components/DishImage';
import { withoutHidden } from '../domain/availability';
import { filterMenu } from '../domain/menu';
import type { MenuItem } from '../domain/types';
import { useOrder } from '../state/OrderContext';

const SESSION_KEY = 'clickeatery.admin.v1';

const ERRORS: Record<string, string> = {
  wrong_pin: 'Wrong PIN.',
  too_many_attempts: 'Too many wrong tries. Wait 15 minutes and try again.',
  locked_today: 'Too many wrong tries today. Sign-in is locked for up to 24 hours.',
  pin_already_set: 'A PIN has already been set. Reload the page and sign in.',
  storage_not_connected: 'Storage is not connected yet. See "Admin page" in the README.',
};

type Result =
  | { ok: true; hidden: string[]; pinSet?: boolean }
  | { ok: false; error: string; message: string };

async function callAdmin(body: object): Promise<Result> {
  try {
    const response = await fetch('/api/menu', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as { hidden?: string[]; pinSet?: boolean; error?: string };
    if (response.ok) return { ok: true, hidden: data.hidden ?? [], pinSet: data.pinSet };
    const error = data.error ?? 'unknown';
    return { ok: false, error, message: ERRORS[error] ?? 'Something went wrong. Please try again.' };
  } catch {
    return { ok: false, error: 'network', message: "Couldn't reach the server. Check your connection." };
  }
}

function remember(pin: string | null) {
  try {
    if (pin === null) window.sessionStorage.removeItem(SESSION_KEY);
    else window.sessionStorage.setItem(SESSION_KEY, pin);
  } catch {
    // Without storage the owner just types the PIN again.
  }
}

function recall(): string | null {
  try {
    return window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

const cardClass = 'rounded-3xl border border-line/70 bg-card shadow-card';

function PinField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="mt-4">
      <label htmlFor={id} className="block text-sm font-bold text-ink">
        {label}
      </label>
      <input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        className="mt-1.5 block min-h-12 w-full rounded-2xl border border-line bg-paper px-4 text-center text-xl tracking-[0.4em] text-ink"
      />
    </div>
  );
}

function DishSwitch({
  item,
  available,
  busy,
  onToggle,
}: {
  item: MenuItem;
  available: boolean;
  busy: boolean;
  onToggle: () => void;
}) {
  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <span className={`size-12 shrink-0 overflow-hidden rounded-xl bg-paper-deep ${available ? '' : 'grayscale'}`}>
        <DishImage src={item.image} alt="" iconClassName="size-5" />
      </span>
      <span className="min-w-0 flex-1 text-sm font-semibold break-words text-ink">{item.name}</span>
      <button
        type="button"
        role="switch"
        aria-checked={available}
        aria-label={item.name}
        disabled={busy}
        onClick={onToggle}
        className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 disabled:cursor-wait disabled:opacity-60"
      >
        <span className={`w-16 text-right text-xs font-bold ${available ? 'text-veg' : 'text-danger'}`}>
          {available ? 'Available' : 'Hidden'}
        </span>
        <span
          aria-hidden="true"
          className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors duration-200 ${
            available ? 'justify-end bg-veg' : 'justify-start bg-muted'
          }`}
        >
          <span className="size-5 rounded-full bg-white shadow-sm" />
        </span>
      </button>
    </li>
  );
}

export default function AdminPage() {
  const { config, menuIndex } = useOrder();
  const searchId = useId();

  const [screen, setScreen] = useState<'loading' | 'setup' | 'sign-in' | 'manage'>('loading');
  const [pin, setPin] = useState('');
  const [entry, setEntry] = useState('');
  const [repeat, setRepeat] = useState('');
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const [waiting, setWaiting] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [hiddenOnly, setHiddenOnly] = useState(false);

  async function enter(action: 'setup' | 'sign-in', candidate: string) {
    setWaiting(true);
    setError('');
    const result = await callAdmin({ action, pin: candidate });
    setWaiting(false);
    if (result.ok) {
      setPin(candidate);
      setHidden(new Set(result.hidden));
      setEntry('');
      setRepeat('');
      setScreen('manage');
      remember(candidate);
    } else {
      setError(result.message);
      setScreen(action === 'setup' && result.error !== 'pin_already_set' ? 'setup' : 'sign-in');
      if (result.error === 'wrong_pin') remember(null);
    }
  }

  async function open() {
    const status = await callAdmin({ action: 'status' });
    if (!status.ok) {
      setError(status.message);
      setScreen('sign-in');
      return;
    }
    if (!status.pinSet) {
      setScreen('setup');
      return;
    }
    // Stay signed in after a reload, until the tab is closed.
    const saved = recall();
    if (saved !== null) await enter('sign-in', saved);
    else setScreen('sign-in');
  }

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `Admin – ${config.name}`;
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    document.head.appendChild(robots);
    void open();
    return () => {
      document.title = previousTitle;
      robots.remove();
    };
    // Runs once when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (entry.length !== 6) return setError('Enter 6 digits.');
    if (screen === 'setup' && entry !== repeat) return setError('The two PINs are different.');
    void enter(screen === 'setup' ? 'setup' : 'sign-in', entry);
  }

  function signOut() {
    remember(null);
    setPin('');
    setHidden(new Set());
    setError('');
    setScreen('sign-in');
  }

  function withId(set: ReadonlySet<string>, id: string, present: boolean): Set<string> {
    const next = new Set(set);
    if (present) next.add(id);
    else next.delete(id);
    return next;
  }

  async function toggle(item: MenuItem) {
    const hide = !hidden.has(item.id);
    setError('');
    setBusy((current) => withId(current, item.id, true));
    setHidden((current) => withId(current, item.id, hide));
    const result = await callAdmin({ action: 'set', pin, itemId: item.id, hidden: hide });
    setBusy((current) => withId(current, item.id, false));
    if (!result.ok) {
      setHidden((current) => withId(current, item.id, !hide));
      setError(`${item.name} was not changed. ${result.message}`);
    }
  }

  if (screen !== 'manage') {
    const setup = screen === 'setup';
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
        {screen === 'loading' ? (
          <p role="status" className="text-center text-sm text-muted">
            Loading…
          </p>
        ) : (
          <form noValidate onSubmit={handleSubmit} className={`p-6 ${cardClass}`}>
            <h1 className="text-2xl font-bold text-ink">{setup ? 'Create your PIN' : 'Staff sign in'}</h1>
            <p className="mt-1 text-sm text-muted">
              {setup ? 'Choose 6 digits and keep them private.' : config.name}
            </p>
            <PinField label={setup ? 'New PIN' : 'PIN'} value={entry} onChange={setEntry} />
            {setup && <PinField label="Type it again" value={repeat} onChange={setRepeat} />}
            {error !== '' && (
              <p role="alert" className="mt-3 text-sm font-medium text-danger">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={waiting}
              className="mt-5 min-h-12 w-full cursor-pointer rounded-full bg-coral text-sm font-bold text-white hover:bg-coral-hover disabled:cursor-wait disabled:opacity-60"
            >
              {waiting ? 'Please wait…' : setup ? 'Save PIN' : 'Sign in'}
            </button>
          </form>
        )}
      </main>
    );
  }

  const hiddenCount = [...hidden].filter((id) => menuIndex.has(id)).length;
  const onlyHidden = hiddenOnly
    ? withoutHidden(config.menu, new Set([...menuIndex.keys()].filter((id) => !hidden.has(id))))
    : config.menu;
  const shown = filterMenu(onlyHidden, query);

  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-4 py-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">Menu availability</h1>
        <button
          type="button"
          onClick={signOut}
          className="min-h-11 shrink-0 cursor-pointer rounded-full border border-line bg-card px-4 text-sm font-bold text-ink hover:bg-paper-deep"
        >
          Sign out
        </button>
      </div>
      <p className="mt-1 text-sm text-muted">
        Switch a dish off to hide it from customers. Changes save straight away.
      </p>

      <label htmlFor={searchId} className="sr-only">
        Search dishes
      </label>
      <div className="relative mt-4">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
        <input
          id={searchId}
          type="search"
          placeholder="Search dishes"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="block min-h-12 w-full rounded-2xl border border-line bg-card pr-4 pl-11 text-base text-ink shadow-card"
        />
      </div>

      <div className="mt-3 flex gap-2">
        {[
          { value: false, label: 'All dishes' },
          { value: true, label: `Hidden (${hiddenCount})` },
        ].map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={hiddenOnly === option.value}
            onClick={() => setHiddenOnly(option.value)}
            className={`min-h-11 cursor-pointer rounded-full px-4 text-sm font-bold ${
              hiddenOnly === option.value ? 'bg-coral text-white' : 'bg-card text-ink hover:bg-paper-deep'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {error !== '' && (
        <p role="alert" className="sticky top-2 z-10 mt-3 rounded-2xl border border-danger bg-card px-3 py-2 text-sm font-medium text-danger shadow-card">
          {error}
        </p>
      )}

      {shown.length === 0 && (
        <p className={`mt-4 px-4 py-8 text-center text-sm text-muted ${cardClass}`}>
          {hiddenOnly && query.trim() === '' ? 'No dishes are hidden.' : 'No dishes found.'}
        </p>
      )}

      {shown.map((category) => (
        <section key={category.id} className="mt-6">
          <h2 className="text-lg font-bold text-ink">{category.name}</h2>
          {[
            { id: category.id, name: null, items: category.items ?? [] },
            ...(category.subcategories ?? []),
          ]
            .filter((group) => group.items.length > 0)
            .map((group) => (
              <div key={group.id} className="mt-2">
                {group.name !== null && <h3 className="mb-1.5 text-sm font-semibold text-muted">{group.name}</h3>}
                <ul className={`divide-y divide-line/60 ${cardClass}`}>
                  {group.items.map((item) => (
                    <DishSwitch
                      key={item.id}
                      item={item}
                      available={!hidden.has(item.id)}
                      busy={busy.has(item.id)}
                      onToggle={() => void toggle(item)}
                    />
                  ))}
                </ul>
              </div>
            ))}
        </section>
      ))}
    </main>
  );
}
