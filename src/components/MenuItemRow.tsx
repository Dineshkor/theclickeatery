// One dish card in the responsive 2-column mobile grid (Screen 1 of the reference UI).
// Tapping the photo or title opens the rich Dish Detail sheet; tapping the coral + button
// fast-adds simple dishes directly (or opens options for configurable dishes).

import { useEffect, useRef } from 'react';
import { Check, Plus } from 'lucide-react';
import { lineKey } from '../domain/cart';
import { formatINR } from '../domain/pricing';
import { needsOptions } from '../domain/selection';
import type { MenuItem } from '../domain/types';
import { useOrder } from '../state/OrderContext';
import DishImage from './DishImage';
import DietaryBadge from './DietaryBadge';
import QuantityStepper from './QuantityStepper';

export interface MenuItemRowProps {
  item: MenuItem;
  categoryId?: string;
  onChooseOptions: (item: MenuItem) => void;
}

const NO_OPTIONS = { variantId: null, addOnIds: [] };

function displayPrice(item: MenuItem): { label: string; isRange: boolean; variantsText: string | null } {
  const variants = item.variants ?? [];
  const priced = variants.length > 0 && variants.every((v) => v.price !== undefined);
  if (priced) {
    const prices = variants.map((v) => v.price!);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return {
      label: min === max ? formatINR(min) : `${formatINR(min)}+`,
      isRange: min !== max,
      variantsText: variants.map((v) => `${v.name} ${formatINR(v.price!)}`).join(' · '),
    };
  }
  return {
    label: formatINR(item.basePrice ?? 0),
    isRange: false,
    variantsText: variants.length > 0 ? variants.map((v) => v.name).join(' / ') : null,
  };
}

export default function MenuItemRow({ item, categoryId, onChooseOptions }: MenuItemRowProps) {
  const { lines, addItem, increment, decrement, quantityForItem } = useOrder();
  const hasOptions = needsOptions(item);
  const opensSheet = hasOptions || Boolean(item.containsSpices) || Boolean(item.customization);
  const key = lineKey(item.id, NO_OPTIONS);
  const simpleLine = opensSheet ? undefined : lines.find((l) => l.key === key);
  const showStepper = simpleLine !== undefined;
  const totalInCart = quantityForItem(item.id);
  const priceInfo = displayPrice(item);

  const addRef = useRef<HTMLButtonElement>(null);
  const incrementRef = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<'add' | 'stepper' | null>(null);
  useEffect(() => {
    if (pendingFocus.current === 'stepper') incrementRef.current?.focus();
    else if (pendingFocus.current === 'add') addRef.current?.focus();
    pendingFocus.current = null;
  }, [showStepper]);

  function handleAdd() {
    if (opensSheet) {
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

  const subtitle = item.description ?? priceInfo.variantsText ?? '';

  return (
    <li className="group flex h-full flex-col overflow-hidden rounded-[22px] border border-line/60 bg-card shadow-card transition-shadow duration-200 hover:shadow-soft">
      {/* Clicking the photo opens the rich Dish Detail sheet (Screen 2). */}
      <button
        type="button"
        onClick={() => onChooseOptions(item)}
        aria-label={`View details for ${item.name}`}
        className="relative block aspect-square w-full overflow-hidden bg-paper-deep text-left focus-visible:-outline-offset-2"
      >
        <DishImage
          src={item.image}
          alt={item.name}
          categoryId={categoryId}
          className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          iconClassName="size-6"
        />

        {/* Dietary badge in top-left corner for instant scanning. */}
        {item.dietary && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center rounded-md bg-card/90 p-1 shadow-sm backdrop-blur-sm">
            <DietaryBadge dietary={item.dietary} />
          </span>
        )}

        {/* Subtle circular checkmark badge in top-right when dish is in the cart (like reference UI). */}
        {totalInCart > 0 && (
          <span
            aria-label={`${totalInCart} in cart`}
            className="absolute top-2.5 right-2.5 inline-flex h-6 min-w-6 items-center justify-center gap-0.5 rounded-full bg-card px-1.5 text-[11px] font-bold text-coral shadow-sm tabular-nums"
          >
            <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
            {totalInCart > 1 && <span>{totalInCart}</span>}
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col p-3 sm:p-3.5">
        <button
          type="button"
          onClick={() => onChooseOptions(item)}
          className="text-left focus-visible:rounded-md"
        >
          <p className="line-clamp-2 text-[0.95rem] leading-snug font-bold break-words text-ink">
            {item.name}
          </p>
        </button>

        {subtitle && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{subtitle}</p>
        )}

        {/* Show both variant prices when priced per variant (e.g. Veg ₹130 · Chicken ₹170). */}
        {priceInfo.isRange && priceInfo.variantsText && (
          <p className="mt-1 text-[11px] font-semibold text-coral-text tabular-nums">
            {item.variants!.map((v, i) => (
              <span key={v.id}>
                {i > 0 && <span className="mx-1 text-muted">·</span>}
                <span className="whitespace-nowrap">
                  {v.name} <span>{formatINR(v.price!)}</span>
                </span>
              </span>
            ))}
          </p>
        )}

        {!priceInfo.isRange && hasOptions && item.variants && item.variants.length > 0 && (
          <p className="mt-1 text-[11px] font-medium text-muted">
            {item.variants.map((v) => v.name).join(' · ')}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          {!priceInfo.isRange ? (
            <span className="text-[0.95rem] font-bold whitespace-nowrap text-coral tabular-nums">
              {priceInfo.label}
            </span>
          ) : (
            <span className="text-xs font-bold whitespace-nowrap text-coral tabular-nums">
              From {formatINR(Math.min(...item.variants!.map((v) => v.price!)))}
            </span>
          )}

          {showStepper ? (
            <QuantityStepper
              compact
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
              className="grid size-10 shrink-0 touch-manipulation cursor-pointer place-items-center rounded-full bg-coral text-white shadow-card transition-colors duration-150 hover:bg-coral-hover active:scale-95"
            >
              <Plus aria-hidden="true" className="size-5" strokeWidth={2.5} />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
