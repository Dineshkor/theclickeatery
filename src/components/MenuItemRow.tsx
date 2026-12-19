// One dish in a menu section: name and price joined by a dotted leader like the printed menu,
// per-variant prices, option hints and the Add pill or quantity stepper (Req 3.2, 3.3, 4.1, 4.5, 5.3).

import { Fragment, useEffect, useRef } from 'react';
import { Plus } from 'lucide-react';
import { lineKey } from '../domain/cart';
import { formatINR } from '../domain/pricing';
import { needsOptions } from '../domain/selection';
import type { MenuItem } from '../domain/types';
import { useOrder } from '../state/OrderContext';
import QuantityStepper from './QuantityStepper';

export interface MenuItemRowProps {
  item: MenuItem;
  onChooseOptions: (item: MenuItem) => void;
}

const separator = (
  <span aria-hidden="true" className="mx-1.5 text-brass">
    ·
  </span>
);

/** Price in Karla (Fraunces has no ₹ glyph), forest semibold, aligned figures. */
const priceClass = 'font-sans font-semibold whitespace-nowrap text-forest tabular-nums';

function hasPricedVariants(item: MenuItem): boolean {
  const variants = item.variants ?? [];
  return variants.length > 0 && variants.every((v) => v.price !== undefined);
}

/** Name, dotted leader and single price on one baseline. Items priced per variant show the name only. */
function NameLine({ item }: { item: MenuItem }) {
  const priced = hasPricedVariants(item);
  return (
    // flex-wrap: on narrow phones a long name keeps whole words and the leader and price drop
    // to the next line together (one growing group) instead of squeezing the name, so the
    // price always stays right-aligned at the end of its leader.
    <div className="flex flex-wrap items-baseline">
      <p className="min-w-0 font-medium break-words text-ink">{item.name}</p>
      {!priced && (
        <span className="flex flex-[1_0_auto] items-baseline">
          <span aria-hidden="true" className="leader" />
          <span className={priceClass}>{formatINR(item.basePrice ?? 0)}</span>
        </span>
      )}
    </div>
  );
}

/** "Veg ₹130 · Chicken ₹170" for items whose variants set the price (Req 3.3). */
function VariantPrices({ item }: { item: MenuItem }) {
  if (!hasPricedVariants(item)) return null;
  const variants = item.variants ?? [];
  return (
    <p className="mt-0.5 text-sm text-muted">
      {variants.map((v, i) => (
        <Fragment key={v.id}>
          {i > 0 && <> {separator} </>}
          <span className="whitespace-nowrap">
            {v.name} <span className={priceClass}>{formatINR(v.price!)}</span>
          </span>
        </Fragment>
      ))}
    </p>
  );
}

function OptionHints({ item }: { item: MenuItem }) {
  const variants = item.variants ?? [];
  const addOns = item.addOns ?? [];
  const unpricedVariants = variants.length > 0 && variants.every((v) => v.price === undefined);

  return (
    <>
      {unpricedVariants && (
        <p className="mt-0.5 text-sm text-muted">{variants.map((v) => v.name).join(' or ')}</p>
      )}
      {addOns.length > 0 && (
        <p className="mt-0.5 text-sm text-muted">
          Extras:{' '}
          {addOns.map((a, i) => (
            <Fragment key={a.id}>
              {i > 0 && <> {separator} </>}
              <span className="whitespace-nowrap">
                {a.name} <span className="tabular-nums">+{formatINR(a.price)}</span>
              </span>
            </Fragment>
          ))}
        </p>
      )}
    </>
  );
}

const NO_OPTIONS = { variantId: null, addOnIds: [] };

export default function MenuItemRow({ item, onChooseOptions }: MenuItemRowProps) {
  const { lines, addItem, increment, decrement, quantityForItem } = useOrder();
  const hasOptions = needsOptions(item);
  const key = lineKey(item.id, NO_OPTIONS);
  const simpleLine = hasOptions ? undefined : lines.find((l) => l.key === key);
  const showStepper = simpleLine !== undefined;

  // Keep keyboard focus in the row when the Add button and the stepper swap places.
  const addRef = useRef<HTMLButtonElement>(null);
  const incrementRef = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<'add' | 'stepper' | null>(null);
  useEffect(() => {
    if (pendingFocus.current === 'stepper') incrementRef.current?.focus();
    else if (pendingFocus.current === 'add') addRef.current?.focus();
    pendingFocus.current = null;
  }, [showStepper]);

  function handleAdd() {
    if (hasOptions) {
      onChooseOptions(item);
      return;
    }
    pendingFocus.current = 'stepper';
    addItem(item.id, NO_OPTIONS);
  }

  function handleDecrement() {
    if (simpleLine && simpleLine.quantity <= 1) pendingFocus.current = 'add';
    decrement(key);
  }

  const inCart = hasOptions ? quantityForItem(item.id) : 0;

  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">
      <div className="min-w-0 flex-1">
        <NameLine item={item} />
        <VariantPrices item={item} />
        <OptionHints item={item} />
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        {showStepper ? (
          <QuantityStepper
            quantity={simpleLine.quantity}
            onIncrement={() => increment(key)}
            onDecrement={handleDecrement}
            itemName={item.name}
            incrementRef={incrementRef}
          />
        ) : (
          <button
            ref={addRef}
            type="button"
            aria-label={`Add ${item.name}`}
            onClick={handleAdd}
            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-forest bg-card px-4 text-sm font-bold tracking-wide text-forest transition-[color,background-color,box-shadow] duration-200 hover:bg-forest hover:text-white hover:shadow-card active:bg-forest-hover active:text-white"
          >
            <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
            Add
          </button>
        )}
        {inCart > 0 && (
          // Forest on paper-deep, 8.2:1.
          <span className="rounded-full bg-paper-deep px-2.5 py-0.5 text-xs font-bold text-forest tabular-nums">
            {inCart} in cart
          </span>
        )}
      </div>
    </li>
  );
}
