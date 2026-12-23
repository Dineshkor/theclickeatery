// Coral minus / quantity / plus control matching the mobile reference UI.
// Becomes a remove button at quantity 1 and disables plus at MAX_QTY with polite live announcement.

import type { Ref } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { MAX_QTY } from '../domain/cart';

export interface QuantityStepperProps {
  quantity: number;
  onIncrement: () => void;
  onDecrement: () => void;
  itemName: string;
  incrementRef?: Ref<HTMLButtonElement>;
  compact?: boolean;
  /** Set false when an adjacent remove button is already rendered, avoiding two trash icons side-by-side. */
  showTrashIcon?: boolean;
}

export default function QuantityStepper({
  quantity,
  onIncrement,
  onDecrement,
  itemName,
  incrementRef,
  compact = false,
  showTrashIcon = true,
}: QuantityStepperProps) {
  const atMax = quantity >= MAX_QTY;
  const isLast = quantity <= 1;
  const useTrash = isLast && showTrashIcon;
  const MinusIcon = useTrash ? Trash2 : Minus;
  const btnSize = compact ? 'size-8' : 'size-10';
  const iconSize = compact ? 'size-3.5' : 'size-4.5';

  return (
    <div className="flex flex-col items-end">
      <div
        role="group"
        aria-label={`Quantity of ${itemName}`}
        className="inline-flex items-center gap-1 rounded-full bg-paper-deep/70 p-0.5"
      >
        <button
          type="button"
          aria-label={isLast ? `Remove ${itemName}` : `Decrease ${itemName}`}
          onClick={onDecrement}
          className={`inline-flex ${btnSize} shrink-0 cursor-pointer items-center justify-center rounded-full bg-coral text-white transition-colors duration-150 hover:bg-coral-hover active:scale-95`}
        >
          <MinusIcon aria-hidden="true" className={useTrash ? (compact ? 'size-3.5' : 'size-4') : iconSize} />
        </button>
        <span
          aria-live="polite"
          aria-atomic="true"
          className={`${compact ? 'min-w-5 text-sm' : 'min-w-7 text-base'} text-center font-bold text-ink tabular-nums`}
        >
          {quantity}
        </span>
        <button
          ref={incrementRef}
          type="button"
          aria-label={`Increase ${itemName}`}
          onClick={onIncrement}
          disabled={atMax}
          className={`inline-flex ${btnSize} shrink-0 cursor-pointer items-center justify-center rounded-full bg-coral text-white transition-colors duration-150 hover:bg-coral-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-coral`}
        >
          <Plus aria-hidden="true" className={iconSize} strokeWidth={2.5} />
        </button>
      </div>
      <p role="status" aria-live="polite" className="text-[11px] text-muted">
        {atMax && <span className="mt-1 block">Maximum {MAX_QTY} per item</span>}
      </p>
    </div>
  );
}
