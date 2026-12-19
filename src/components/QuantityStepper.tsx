// Minus / quantity / plus control for a cart line (Req 5.3, 9.2, 9.4).
// The minus button becomes a remove button at quantity 1. Plus is disabled at MAX_QTY,
// and a polite live region says why.

import type { Ref } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { MAX_QTY } from '../domain/cart';

export interface QuantityStepperProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  /** Used in the buttons' accessible names, e.g. "Increase Creamy Tomato". */
  itemName: string;
  /** Lets the parent move focus to the plus button after the stepper appears. */
  incrementRef?: Ref<HTMLButtonElement>;
}

const buttonBase =
  'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50';

export default function QuantityStepper({
  quantity,
  onIncrement,
  onDecrement,
  itemName,
  incrementRef,
}: QuantityStepperProps) {
  const atMax = quantity >= MAX_QTY;
  const isLast = quantity <= 1;
  const MinusIcon = isLast ? Trash2 : Minus;

  return (
    <div className="flex flex-col items-end">
      {/* Segmented pill. The outline is a ring (box-shadow), so the control stays 44px tall
          and the row does not shift when it replaces the Add pill. */}
      <div
        role="group"
        aria-label={`Quantity of ${itemName}`}
        className="flex items-center rounded-full bg-card ring-1 ring-forest"
      >
        <button
          type="button"
          aria-label={isLast ? `Remove ${itemName}` : `Decrease ${itemName}`}
          onClick={onDecrement}
          className={`${buttonBase} text-forest hover:bg-paper-deep`}
        >
          <MinusIcon aria-hidden="true" className={isLast ? 'size-4.5' : 'size-5'} />
        </button>
        <span
          aria-live="polite"
          aria-atomic="true"
          className="min-w-8 text-center text-base font-bold text-ink tabular-nums"
        >
          {quantity}
        </span>
        <button
          ref={incrementRef}
          type="button"
          aria-label={`Increase ${itemName}`}
          onClick={onIncrement}
          disabled={atMax}
          className={`${buttonBase} bg-forest text-white hover:bg-forest-hover disabled:hover:bg-forest`}
        >
          <Plus aria-hidden="true" className="size-5" />
        </button>
      </div>
      {/* Always rendered so screen readers pick up the message when it appears. */}
      <p role="status" aria-live="polite" className="text-xs text-muted">
        {atMax && <span className="mt-1 block">Maximum {MAX_QTY} per item</span>}
      </p>
    </div>
  );
}
