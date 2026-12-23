// Dish Detail Bottom Sheet matching Screen 2 of the uploaded reference UI:
// Full-bleed food photo hero with floating back button, overlapping rounded-t-3xl body,
// centered title + verified check badge, tagline, dietary indicator + coral price,
// variant radio cards, add-on toggle/plus rows, optional dish note, and sticky total footer.

import { useId, useState } from 'react';
import { BadgeCheck, Check, ChevronLeft, Info, Minus, Plus, Share2 } from 'lucide-react';
import { lineKey, MAX_QTY } from '../domain/cart';
import { formatINR, unitPrice } from '../domain/pricing';
import { isSelectionValid } from '../domain/selection';
import type { MenuItem, Selection } from '../domain/types';
import { DISH_NOTE_MAX, useOrder } from '../state/OrderContext';
import BottomSheet from './BottomSheet';
import DietaryBadge from './DietaryBadge';
import DishImage from './DishImage';

export interface OptionsSheetProps {
  item: MenuItem | null;
  onClose: () => void;
}

const EMPTY_SELECTION: Selection = { variantId: null, addOnIds: [] };

const CUSTOMIZATION_PRESETS = {
  spiced: {
    notice:
      'Contains spices — sensitive to heat or prefer less salt? Pick a preference or add a note below.',
    chips: ['Less spicy', 'No extra chilli', 'Less salt', 'Extra spicy'],
    placeholder: 'Less spicy, less salt, no onion...',
  },
  soup: {
    notice:
      'Served hot — prefer less salt, less spicy, or no croutons? Pick a preference or add a note below.',
    chips: ['Less salt', 'Less spicy', 'No croutons', 'Extra hot'],
    placeholder: 'Less salt, less spicy, no croutons...',
  },
  salad: {
    notice:
      'Freshly prepared — prefer less salt, no onion, or lighter seasoning? Pick a preference or add a note below.',
    chips: ['Less salt', 'No salt', 'No onion', 'No chaat masala'],
    placeholder: 'Less salt, no onion, extra lemon...',
  },
  'hot-drink': {
    notice:
      'Made fresh to order — prefer less sugar, no sugar, or extra hot? Pick a preference or add a note below.',
    chips: ['Less sugar', 'No sugar', 'Extra hot', 'Extra strong'],
    placeholder: 'Less sugar, no sugar, extra hot...',
  },
  'cold-drink': {
    notice:
      'Chilled to order — prefer less sugar, less ice, or no ice? Pick a preference or add a note below.',
    chips: ['Less sugar', 'No sugar', 'Less ice', 'No ice'],
    placeholder: 'Less sugar, less ice, extra mint...',
  },
  general: {
    notice:
      'Want this customized (less salt, less spicy, or special request)? Pick a preference or add a note below.',
    chips: ['Less salt', 'Less spicy', 'No onion', 'Extra crispy'],
    placeholder: 'Less salt, less spicy, special request...',
  },
} as const;

export default function OptionsSheet({ item, onClose }: OptionsSheetProps) {
  const { lines, addItem, dishNotes, setDishNote } = useOrder();
  const groupName = useId();
  const helperId = useId();
  const noteId = useId();

  const [state, setState] = useState<{
    item: MenuItem | null;
    selection: Selection;
    quantity: number;
    note: string;
    noteDirty: boolean;
  }>({
    item,
    selection: EMPTY_SELECTION,
    quantity: 1,
    note: '',
    noteDirty: false,
  });

  if (state.item !== item) {
    const initialKey = item ? lineKey(item.id, EMPTY_SELECTION) : null;
    setState({
      item,
      selection: EMPTY_SELECTION,
      quantity: 1,
      note: initialKey ? (dishNotes[initialKey] ?? '') : '',
      noteDirty: false,
    });
  }

  const selection = state.item === item ? state.selection : EMPTY_SELECTION;
  const selectedKey = item ? lineKey(item.id, selection) : null;
  const existingQty = selectedKey ? (lines.find((l) => l.key === selectedKey)?.quantity ?? 0) : 0;
  const remainingQty = Math.max(0, MAX_QTY - existingQty);
  const rawQty = state.item === item ? state.quantity : 1;
  const quantity = remainingQty > 0 ? Math.min(rawQty, remainingQty) : 0;
  const note =
    state.item === item
      ? state.noteDirty
        ? state.note
        : (selectedKey ? (dishNotes[selectedKey] ?? state.note) : state.note)
      : '';

  function updateSelection(next: Selection) {
    setState((prev) => {
      if (prev.noteDirty || !item) return { ...prev, item, selection: next };
      const nextKey = lineKey(item.id, next);
      return { ...prev, item, selection: next, note: dishNotes[nextKey] ?? '' };
    });
  }

  const customizationKey = item?.customization ?? (item?.containsSpices ? 'spiced' : null);
  const customization = customizationKey ? CUSTOMIZATION_PRESETS[customizationKey] : null;

  const variants = item?.variants ?? [];
  const addOns = item?.addOns ?? [];
  const valid = item !== null && isSelectionValid(item, selection);
  const missingVariant = variants.length > 0 && selection.variantId === null;
  const atCartMax = valid && remainingQty === 0;
  const canAdd = valid && remainingQty > 0;
  const pricedVariants = variants.filter((v) => v.price !== undefined).map((v) => v.price!);
  const minVariantPrice =
    pricedVariants.length > 0 && pricedVariants.length === variants.length
      ? Math.min(...pricedVariants)
      : null;
  const singlePrice = item ? unitPrice(item, selection) : 0;
  const totalPrice = singlePrice * Math.max(1, quantity);
  const showStartingPrice = missingVariant && minVariantPrice !== null;

  function toggleAddOn(id: string) {
    const has = selection.addOnIds.includes(id);
    updateSelection({
      variantId: selection.variantId,
      addOnIds: has ? selection.addOnIds.filter((a) => a !== id) : [...selection.addOnIds, id],
    });
  }

  function toggleQuickNote(chip: string) {
    setState((prev) => {
      const current = prev.noteDirty
        ? prev.note
        : selectedKey
          ? (dishNotes[selectedKey] ?? prev.note)
          : prev.note;
      const parts = current
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      const exists = parts.some((p) => p.toLowerCase() === chip.toLowerCase());
      const nextParts = exists
        ? parts.filter((p) => p.toLowerCase() !== chip.toLowerCase())
        : [...parts, chip];
      const joined = nextParts.join(', ');
      if (!exists && joined.length > DISH_NOTE_MAX) return prev;
      return { ...prev, note: joined, noteDirty: true };
    });
  }

  function handleAdd() {
    if (!item || !selectedKey || !isSelectionValid(item, selection) || remainingQty === 0) return;
    const toAdd = Math.max(1, Math.min(quantity, remainingQty));
    for (let i = 0; i < toAdd; i++) {
      addItem(item.id, selection);
    }
    const trimmedNote = note.trim();
    if (trimmedNote !== '') {
      setDishNote(selectedKey, trimmedNote);
    } else if (state.noteDirty && selectedKey in dishNotes) {
      setDishNote(selectedKey, '');
    }
    onClose();
  }

  async function handleShare() {
    if (!item) return;
    const text = `${item.name} — ${formatINR(singlePrice)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: item.name, text });
      } catch {
        // User cancelled share sheet.
      }
    }
  }

  const footer = item ? (
    <div className="flex flex-col gap-2">
      {missingVariant && (
        <p id={helperId} className="text-xs font-medium text-muted">
          Pick an option to continue
        </p>
      )}
      {atCartMax && (
        <p id={helperId} className="text-xs font-medium text-danger">
          Already at maximum ({MAX_QTY}) in your cart
        </p>
      )}
      {!missingVariant && !atCartMax && existingQty > 0 && (
        <p className="text-xs font-medium text-muted tabular-nums">
          {existingQty} in cart · can add up to {remainingQty} more
        </p>
      )}
      <div className="flex items-center justify-between gap-3">
        <div className="shrink-0">
          <span className="block text-xs font-semibold text-muted">
            {atCartMax ? 'In cart' : showStartingPrice ? 'Starts at' : 'Total:'}
          </span>
          <span
            className="block text-xl leading-tight font-bold text-coral tabular-nums"
            aria-live="polite"
          >
            {atCartMax
              ? `${existingQty}/${MAX_QTY}`
              : showStartingPrice
                ? formatINR(minVariantPrice!)
                : formatINR(totalPrice)}
          </span>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={!canAdd}
          aria-describedby={missingVariant || atCartMax ? helperId : undefined}
          className="relative z-10 inline-flex min-h-12 min-w-0 flex-1 touch-manipulation cursor-pointer items-center justify-center rounded-full border-2 border-coral bg-card px-5 text-sm font-bold whitespace-nowrap text-coral shadow-card transition-colors duration-150 hover:bg-coral hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:border-line disabled:text-muted disabled:shadow-none disabled:hover:bg-card disabled:hover:text-muted sm:max-w-[230px]"
        >
          Add to cart
          {!showStartingPrice && (
            <>
              {' '}
              <span className="ml-1 tabular-nums max-[359px]:sr-only">
                · {formatINR(totalPrice)}
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  ) : undefined;

  return (
    <BottomSheet
      open={item !== null}
      onClose={onClose}
      title={item?.name ?? ''}
      footer={footer}
      hideHeader
      bodyClassName="p-0"
    >
      {item && (
        <div className="bg-paper">
          {/* Edge-to-edge food photo hero matching Screen 2 of the reference UI */}
          <div className="relative h-60 w-full overflow-hidden bg-paper-deep sm:h-68">
            <DishImage
              src={item.image}
              alt={item.name}
              loading="eager"
              iconClassName="size-7"
              showLabelOnFallback
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 to-transparent"
            />

            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="absolute top-4 left-4 grid size-10 place-items-center rounded-full bg-card/92 text-ink shadow-card backdrop-blur-sm transition-transform hover:bg-card active:scale-95"
            >
              <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </button>

            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <button
                type="button"
                aria-label="Share dish"
                onClick={handleShare}
                className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-card/92 text-ink shadow-card backdrop-blur-sm transition-transform hover:bg-card active:scale-95"
              >
                <Share2 aria-hidden="true" className="size-4.5" />
              </button>
            )}
          </div>

          {/* Overlapping rounded sheet body */}
          <div className="relative -mt-6 rounded-t-[28px] bg-paper px-5 pt-5 pb-6">
            <div className="text-center">
              <div className="inline-flex items-center justify-center gap-1.5">
                <h3 className="text-xl leading-tight font-bold text-ink sm:text-2xl">{item.name}</h3>
                <BadgeCheck aria-hidden="true" className="size-5 shrink-0 fill-coral-bright text-white" />
              </div>
              {item.tagline && <p className="mt-1 text-xs font-medium text-muted">{item.tagline}</p>}
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <DietaryBadge dietary={item.dietary} size="md" showLabel />
              <span className="ml-auto text-xl font-bold text-coral tabular-nums">
                {showStartingPrice ? `From ${formatINR(minVariantPrice!)}` : formatINR(singlePrice)}
              </span>
            </div>

            {item.description && (
              <p className="mt-3 text-sm leading-relaxed text-muted">{item.description}</p>
            )}

            {customization && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-coral/25 bg-coral-soft/70 p-3 text-left">
                <Info
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-coral"
                  strokeWidth={2.2}
                />
                <p className="text-xs leading-relaxed text-ink">{customization.notice}</p>
              </div>
            )}

            {/* Variants (single-choice required radio list) */}
            {variants.length > 0 && (
              <fieldset className="mt-6 flex flex-col gap-2">
                <legend className="mb-2.5 flex w-full items-center justify-between gap-2 text-base font-bold text-ink">
                  <span>Choose one</span>
                  <span className="rounded-full bg-coral-soft px-2.5 py-0.5 text-xs font-bold text-coral-text">
                    Required
                  </span>
                </legend>
                {variants.map((variant) => {
                  const checked = selection.variantId === variant.id;
                  return (
                    <label
                      key={variant.id}
                      className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl border px-4 py-2.5 transition-all duration-150 ${
                        checked
                          ? 'border-coral bg-card ring-1 ring-coral'
                          : 'border-line bg-card/80 hover:border-coral/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`${groupName}-variant`}
                        value={variant.id}
                        checked={checked}
                        onChange={() =>
                          updateSelection({ variantId: variant.id, addOnIds: selection.addOnIds })
                        }
                        className="size-4.5 shrink-0 cursor-pointer accent-coral"
                      />
                      <span className="min-w-0 flex-1 font-semibold break-words text-ink">
                        {variant.name}
                      </span>{' '}
                      {variant.price !== undefined && (
                        <span className="font-bold whitespace-nowrap text-coral tabular-nums">
                          {formatINR(variant.price)}
                        </span>
                      )}
                    </label>
                  );
                })}
              </fieldset>
            )}

            {/* Add-ons (optional multi-choice rows styled with coral circular buttons like Screen 2) */}
            {addOns.length > 0 && (
              <fieldset className="mt-6">
                <legend className="mb-2.5 text-base font-bold text-ink">Add extras (optional)</legend>
                <div className="divide-y divide-line/60 rounded-2xl bg-card px-4 shadow-card">
                  {addOns.map((addOn) => {
                    const checked = selection.addOnIds.includes(addOn.id);
                    return (
                      <label
                        key={addOn.id}
                        className="flex min-h-13 cursor-pointer items-center justify-between gap-3 py-2.5"
                      >
                        <input
                          type="checkbox"
                          value={addOn.id}
                          checked={checked}
                          onChange={() => toggleAddOn(addOn.id)}
                          className="sr-only"
                        />
                        <span className="min-w-0 flex-1 text-sm font-semibold text-ink">
                          {addOn.name}{' '}
                          <span className="font-medium text-muted tabular-nums">
                            {`+${formatINR(addOn.price)}`}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={`grid size-8 shrink-0 place-items-center rounded-full transition-colors ${
                            checked
                              ? 'bg-coral text-white'
                              : 'border border-coral-bright bg-coral-soft text-coral'
                          }`}
                        >
                          {checked ? (
                            <Check className="size-4" strokeWidth={3} />
                          ) : (
                            <Plus className="size-4" strokeWidth={2.5} />
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {/* Quantity selector inside the detail sheet */}
            <div className="mt-6 flex items-center justify-between rounded-2xl bg-card px-4 py-3 shadow-card">
              <span className="text-sm font-bold text-ink">Quantity</span>
              <div className="inline-flex items-center gap-2 rounded-full bg-paper p-1">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  onClick={() => setState((prev) => ({ ...prev, quantity: Math.max(1, prev.quantity - 1) }))}
                  className="grid size-8 place-items-center rounded-full bg-coral text-white transition-colors hover:bg-coral-hover disabled:opacity-40"
                >
                  <Minus aria-hidden="true" className="size-4" />
                </button>
                <span className="min-w-6 text-center text-base font-bold text-ink tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={remainingQty === 0 || quantity >= remainingQty}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      quantity: Math.min(remainingQty, prev.quantity + 1),
                    }))
                  }
                  className="grid size-8 place-items-center rounded-full bg-coral text-white transition-colors hover:bg-coral-hover disabled:opacity-40"
                >
                  <Plus aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>

            {/* Notes box with one-tap spice / salt preference chips for spiced dishes */}
            <div className="mt-6">
              <label htmlFor={noteId} className="mb-2 block text-base font-bold text-ink">
                Notes
              </label>
              {customization && (
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {customization.chips.map((chip) => {
                    const active = note
                      .split(',')
                      .map((p) => p.trim().toLowerCase())
                      .includes(chip.toLowerCase());
                    return (
                      <button
                        key={chip}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleQuickNote(chip)}
                        className={`inline-flex min-h-8 items-center rounded-full border px-3 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-coral bg-coral text-white'
                            : 'border-line bg-card text-ink hover:border-coral/50 hover:bg-coral-soft/60'
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
              )}
              <input
                id={noteId}
                type="text"
                maxLength={DISH_NOTE_MAX}
                value={note}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, note: e.target.value, noteDirty: true }))
                }
                placeholder={
                  customization ? customization.placeholder : 'No onion, extra chutney, less ice...'
                }
                className="min-h-12 w-full rounded-2xl border border-line/80 bg-card px-4 text-sm text-ink shadow-card placeholder:text-muted/80 focus:border-coral focus:ring-2 focus:ring-coral/15 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
