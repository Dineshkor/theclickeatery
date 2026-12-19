import { useId, useState } from 'react';
import { formatINR, unitPrice } from '../domain/pricing';
import { isSelectionValid } from '../domain/selection';
import type { MenuItem, Selection } from '../domain/types';
import { useOrder } from '../state/OrderContext';
import BottomSheet from './BottomSheet';

export interface OptionsSheetProps {
  item: MenuItem | null;
  onClose: () => void;
}

const EMPTY_SELECTION: Selection = { variantId: null, addOnIds: [] };

// Selectable option cards. The selected ring is a box-shadow, so selecting never shifts layout.
// Text on the selected paper-deep fill: ink 13.5:1, forest 8.2:1, muted 6.5:1.
const rowBase =
  'flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-2.5 transition-[color,background-color,border-color,box-shadow] duration-200';
const rowIdle = 'border-line bg-card hover:border-forest/60 hover:bg-paper';
const rowSelected = 'border-forest bg-paper-deep ring-1 ring-forest';
const inputClass = 'size-5 shrink-0 cursor-pointer accent-forest';
const legendClass = 'eyebrow mb-3 text-forest';

/**
 * Bottom sheet for choosing a variant (required, single choice) and add-ons (optional, multi choice)
 * before adding an item to the cart (Req 4.1 to 4.4).
 */
export default function OptionsSheet({ item, onClose }: OptionsSheetProps) {
  const { addItem } = useOrder();
  const groupName = useId();
  const helperId = useId();

  // Reset the selection whenever a different item is shown.
  const [state, setState] = useState<{ item: MenuItem | null; selection: Selection }>({
    item,
    selection: EMPTY_SELECTION,
  });
  if (state.item !== item) {
    setState({ item, selection: EMPTY_SELECTION });
  }
  const selection = state.item === item ? state.selection : EMPTY_SELECTION;

  function update(next: Selection) {
    setState({ item, selection: next });
  }

  const variants = item?.variants ?? [];
  const addOns = item?.addOns ?? [];
  const valid = item !== null && isSelectionValid(item, selection);
  const missingVariant = variants.length > 0 && selection.variantId === null;
  const price = item ? unitPrice(item, selection) : 0;

  function toggleAddOn(id: string) {
    const has = selection.addOnIds.includes(id);
    update({
      variantId: selection.variantId,
      addOnIds: has ? selection.addOnIds.filter((a) => a !== id) : [...selection.addOnIds, id],
    });
  }

  function handleAdd() {
    if (!item || !isSelectionValid(item, selection)) return;
    addItem(item.id, selection);
    onClose();
  }

  const footer = item ? (
    <div className="flex flex-col gap-2">
      {missingVariant && (
        <p id={helperId} className="text-sm text-muted">
          Pick an option to continue
        </p>
      )}
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="shrink-0">
          <span className="eyebrow block text-muted">Price per item</span>
          <span className="block font-sans text-2xl leading-tight font-bold text-ink tabular-nums" aria-live="polite">
            {formatINR(price)}
          </span>
        </div>
        {/* White on pine 14.3:1, on forest (hover) 9.7:1. */}
        <button
          type="button"
          onClick={handleAdd}
          disabled={!valid}
          aria-describedby={missingVariant ? helperId : undefined}
          className="inline-flex min-h-12 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-full bg-pine px-4 font-bold whitespace-nowrap text-white shadow-card transition-colors duration-200 hover:bg-forest disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:bg-pine sm:px-5"
        >
          {/* Below 360px the price is visible only beside the button; it stays in the accessible name. */}
          Add to cart{' '}
          <span className="ml-1 tabular-nums max-[359px]:sr-only">· {formatINR(price)}</span>
        </button>
      </div>
    </div>
  ) : undefined;

  return (
    <BottomSheet open={item !== null} onClose={onClose} title={item?.name ?? ''} footer={footer}>
      {item && (
        <div className="flex flex-col gap-6">
          {variants.length > 0 && (
            <fieldset className="flex flex-col gap-2">
              <legend className={`${legendClass} flex w-full items-center justify-between gap-2`}>
                <span>Choose one</span>{' '}
                {/* Muted on paper-deep, 6.5:1. */}
                <span className="rounded-full bg-paper-deep px-2.5 py-0.5 font-sans text-xs font-bold tracking-normal text-muted normal-case">
                  Required
                </span>
              </legend>
              {variants.map((variant) => {
                const checked = selection.variantId === variant.id;
                return (
                  <label key={variant.id} className={`${rowBase} ${checked ? rowSelected : rowIdle}`}>
                    <input
                      type="radio"
                      name={`${groupName}-variant`}
                      value={variant.id}
                      checked={checked}
                      onChange={() => update({ variantId: variant.id, addOnIds: selection.addOnIds })}
                      className={inputClass}
                    />
                    <span className="min-w-0 flex-1 font-medium break-words text-ink">{variant.name}</span>
                    {variant.price !== undefined && (
                      <>
                        {' '}
                        <span className="font-sans font-semibold whitespace-nowrap text-forest tabular-nums">
                          {formatINR(variant.price)}
                        </span>
                      </>
                    )}
                  </label>
                );
              })}
            </fieldset>
          )}

          {addOns.length > 0 && (
            <fieldset className="flex flex-col gap-2">
              <legend className={legendClass}>Add extras (optional)</legend>
              {addOns.map((addOn) => {
                const checked = selection.addOnIds.includes(addOn.id);
                return (
                  <label key={addOn.id} className={`${rowBase} ${checked ? rowSelected : rowIdle}`}>
                    <input
                      type="checkbox"
                      value={addOn.id}
                      checked={checked}
                      onChange={() => toggleAddOn(addOn.id)}
                      className={inputClass}
                    />
                    <span className="min-w-0 flex-1 font-medium break-words text-ink">{addOn.name}</span>{' '}
                    <span className="font-sans whitespace-nowrap text-muted tabular-nums">{`+${formatINR(addOn.price)}`}</span>
                  </label>
                );
              })}
            </fieldset>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
