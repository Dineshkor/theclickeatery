// Staff page at /admin: switch dishes off and on, change prices, and add dishes or categories.
// Not linked from any customer screen. The PIN is checked on the server.

import { useEffect, useId, useState, type FormEvent } from 'react';
import { Plus, Search } from 'lucide-react';
import { AddCategoryForm, AddDishForm, EditPriceForm, type Save } from '../components/AdminForms';
import BottomSheet from '../components/BottomSheet';
import DishImage from '../components/DishImage';
import { PHOTO_ERROR, resizePhoto } from '../components/resizePhoto';
import { withoutHidden } from '../domain/availability';
import { EMPTY_LIVE_MENU, mergeMenu, parseLiveMenu } from '../domain/customMenu';
import type { LiveMenu } from '../domain/customTypes';
import { buildMenuIndex, filterMenu } from '../domain/menu';
import { formatINR } from '../domain/pricing';
import type { Category, MenuItem } from '../domain/types';
import { useOrder } from '../state/OrderContext';

const SESSION_KEY = 'clickeatery.admin.v1';

const ERRORS: Record<string, string> = {
  wrong_pin: 'Wrong PIN.',
  too_many_attempts: 'Too many wrong tries. Wait 15 minutes and try again.',
  locked_today: 'Too many wrong tries today. Sign-in is locked for up to 24 hours.',
  pin_already_set: 'A PIN has already been set. Reload the page and sign in.',
  storage_not_connected: 'Storage is not connected yet. See "Admin page" in the README.',
  duplicate_name: 'That name is already used.',
  category_not_empty: 'Delete the dishes in this category first.',
  bad_request: 'Check the details and try again.',
};

type Result =
  | { ok: true; menu: LiveMenu; pinSet?: boolean }
  | { ok: false; error: string; message: string };

async function callAdmin(body: object): Promise<Result> {
  try {
    const response = await fetch('/api/menu', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as { pinSet?: boolean; error?: string };
    if (response.ok) return { ok: true, menu: parseLiveMenu(data) ?? EMPTY_LIVE_MENU, pinSet: data.pinSet };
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

const headerButton =
  'flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-coral bg-card px-3 text-sm font-bold text-coral hover:bg-coral-soft';

/** "₹80", or "Veg ₹130 · Chicken ₹170" for a dish priced per variant. */
function priceText(item: MenuItem): string {
  const variants = item.variants ?? [];
  return variants.length > 0 && variants.every((v) => v.price !== undefined)
    ? variants.map((v) => `${v.name} ${formatINR(v.price!)}`).join(' · ')
    : formatINR(item.basePrice ?? 0);
}

function DishSwitch({
  item,
  menuPrice,
  available,
  busy,
  onToggle,
  onEditPrice,
  added,
}: {
  item: MenuItem;
  /** The price before it was changed from this page. */
  menuPrice: string;
  available: boolean;
  busy: boolean;
  onToggle: () => void;
  onEditPrice: () => void;
  /** Given only for dishes added from this page. */
  added?: { uploading: boolean; onPhoto: (file: File) => void; onDelete: () => void };
}) {
  return (
    <li className="px-3 py-2">
      <div className="flex items-center gap-2 min-[360px]:gap-3">
        <span
          className={`size-10 shrink-0 overflow-hidden rounded-xl bg-paper-deep min-[360px]:size-12 ${available ? '' : 'grayscale'}`}
        >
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
      </div>
      <div className="flex flex-wrap items-center gap-x-3 pl-12 text-xs min-[360px]:pl-15">
        <span className="font-medium text-muted tabular-nums">
          {priceText(item)}
          {priceText(item) !== menuPrice && <span className="ml-1 text-coral-text">(was {menuPrice})</span>}
        </span>
        <button
          type="button"
          aria-label={`Edit price of ${item.name}`}
          onClick={onEditPrice}
          className="min-h-11 cursor-pointer px-1 font-bold text-coral underline"
        >
          Edit price
        </button>
        {added && (
          <>
            <label className="flex min-h-11 cursor-pointer items-center rounded-lg px-1 font-bold text-coral underline focus-within:ring-2 focus-within:ring-coral">
            {added.uploading ? 'Uploading…' : item.image ? 'Change photo' : 'Add photo'}
            <input
              type="file"
              accept="image/*"
              aria-label={`Photo for ${item.name}`}
              disabled={added.uploading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) added.onPhoto(file);
              }}
              className="sr-only"
            />
          </label>
          <button
            type="button"
            aria-label={`Delete ${item.name}`}
            onClick={added.onDelete}
            className="min-h-11 cursor-pointer px-1 font-bold text-danger underline"
          >
            Delete
          </button>
          </>
        )}
      </div>
    </li>
  );
}

export default function AdminPage() {
  const { config } = useOrder();
  const searchId = useId();

  const [screen, setScreen] = useState<'loading' | 'setup' | 'sign-in' | 'manage'>('loading');
  const [pin, setPin] = useState('');
  const [entry, setEntry] = useState('');
  const [repeat, setRepeat] = useState('');
  const [live, setLive] = useState<LiveMenu>(EMPTY_LIVE_MENU);
  const [adding, setAdding] = useState<'dish' | 'category' | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState<ReadonlySet<string>>(new Set());
  const [uploading, setUploading] = useState<ReadonlySet<string>>(new Set());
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
      setLive(result.menu);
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
    setLive(EMPTY_LIVE_MENU);
    setAdding(null);
    setEditing(null);
    setNotice('');
    setError('');
    setScreen('sign-in');
  }

  function withId(set: ReadonlySet<string>, id: string, present: boolean): Set<string> {
    const next = new Set(set);
    if (present) next.add(id);
    else next.delete(id);
    return next;
  }

  const hidden = new Set(live.hidden);
  const menu = mergeMenu(config.menu, live);
  const addedDishes = new Set(live.dishes.map((dish) => dish.id));
  const addedCategories = new Set(live.categories.map((category) => category.id));

  function setHiddenInState(itemId: string, hide: boolean) {
    setLive((current) => ({ ...current, hidden: [...withId(new Set(current.hidden), itemId, hide)] }));
  }

  async function toggle(item: MenuItem) {
    const hide = !hidden.has(item.id);
    setError('');
    setNotice('');
    setBusy((current) => withId(current, item.id, true));
    setHiddenInState(item.id, hide);
    const result = await callAdmin({ action: 'set', pin, itemId: item.id, hidden: hide });
    setBusy((current) => withId(current, item.id, false));
    if (!result.ok) {
      setHiddenInState(item.id, !hide);
      setError(`${item.name} was not changed. ${result.message}`);
    }
  }

  const save: Save = async (body, done) => {
    setError('');
    setNotice('');
    const result = await callAdmin({ ...body, pin });
    if (!result.ok) return result.message;
    setLive(result.menu);
    setAdding(null);
    setEditing(null);
    setNotice(done);
    return null;
  };

  async function uploadPhoto(item: MenuItem, file: File) {
    setError('');
    setUploading((current) => withId(current, item.id, true));
    let photo: string | null = null;
    try {
      photo = await resizePhoto(file);
    } catch {
      setError(PHOTO_ERROR);
    }
    if (photo !== null) {
      const problem = await save(
        { action: 'set-photo', itemId: item.id, photo },
        `Photo saved for ${item.name}.`,
      );
      if (problem !== null) setError(`The photo for ${item.name} was not saved. ${problem}`);
    }
    setUploading((current) => withId(current, item.id, false));
  }

  async function remove(body: Record<string, unknown>, name: string) {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    const problem = await save(body, `Deleted ${name}.`);
    if (problem !== null) setError(`${name} was not deleted. ${problem}`);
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

  const index = buildMenuIndex(menu);
  const originals = buildMenuIndex(mergeMenu(config.menu, { ...live, prices: {} }));
  const editingItem = editing === null ? undefined : index.get(editing);
  const ids = [...index.keys()];
  const hiddenCount = ids.filter((id) => hidden.has(id)).length;
  const onlyHidden: Category[] = hiddenOnly
    ? withoutHidden(menu, new Set(ids.filter((id) => !hidden.has(id))))
    : menu;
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
        Switch a dish off to hide it, or edit its price. Changes save straight away.
      </p>

      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => setAdding('dish')} className={headerButton}>
          <Plus aria-hidden="true" className="size-4" />
          Add dish
        </button>
        <button type="button" onClick={() => setAdding('category')} className={headerButton}>
          <Plus aria-hidden="true" className="size-4" />
          Add category
        </button>
      </div>
      <p role="status" className="mt-2 text-sm font-medium text-veg">
        {notice}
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
          {addedCategories.has(category.id) && (category.items ?? []).length === 0 && (
            <div className={`mt-2 flex items-center justify-between gap-3 px-4 py-2 ${cardClass}`}>
              <p className="text-sm text-muted">No dishes yet.</p>
              <button
                type="button"
                onClick={() =>
                  void remove({ action: 'delete-category', categoryId: category.id }, category.name)
                }
                className="min-h-11 cursor-pointer px-2 text-sm font-bold text-danger underline"
              >
                Delete category
              </button>
            </div>
          )}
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
                      menuPrice={priceText(originals.get(item.id) ?? item)}
                      available={!hidden.has(item.id)}
                      busy={busy.has(item.id)}
                      onToggle={() => void toggle(item)}
                      onEditPrice={() => setEditing(item.id)}
                      added={
                        addedDishes.has(item.id)
                          ? {
                              uploading: uploading.has(item.id),
                              onPhoto: (file) => void uploadPhoto(item, file),
                              onDelete: () =>
                                void remove({ action: 'delete-dish', itemId: item.id }, item.name),
                            }
                          : undefined
                      }
                    />
                  ))}
                </ul>
              </div>
            ))}
        </section>
      ))}

      <BottomSheet
        open={adding !== null}
        onClose={() => setAdding(null)}
        title={adding === 'category' ? 'Add category' : 'Add dish'}
      >
        {adding === 'dish' && <AddDishForm menu={menu} save={save} />}
        {adding === 'category' && <AddCategoryForm menu={menu} save={save} />}
      </BottomSheet>
      <BottomSheet
        open={editingItem !== undefined}
        onClose={() => setEditing(null)}
        title={editingItem?.name ?? ''}
      >
        {editingItem && (
          <EditPriceForm
            key={editingItem.id}
            item={editingItem}
            original={originals.get(editingItem.id) ?? editingItem}
            save={save}
          />
        )}
      </BottomSheet>
    </main>
  );
}
