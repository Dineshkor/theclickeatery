// Order lines and total, read from a CartSummary (Req 5.3 to 5.6, 6.2).
// Shared by the cart sheet (editable) and the checkout and confirmation pages (read-only).
// Prices always come from the summary, so every screen shows the same numbers (Req 7.8).

import { Trash2 } from 'lucide-react';
import { formatINR } from '../domain/pricing';
import type { CartSummary, SummaryLine } from '../domain/types';
import { useOrder } from '../state/OrderContext';
import { OrnamentRule } from './decor';
import QuantityStepper from './QuantityStepper';

export interface OrderSummaryProps {
  summary: CartSummary;
  editable?: boolean;
}

/** "1 item" / "4 items". */
export function itemCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'item' : 'items'}`;
}

/** A name that tells lines apart, e.g. "Tandoori Momo (Chicken) + Add Jhol". */
function lineLabel(line: SummaryLine): string {
  let label = line.itemName;
  if (line.variantName) label += ` (${line.variantName})`;
  if (line.addOnNames.length > 0) label += ` + ${line.addOnNames.join(', ')}`;
  return label;
}

function LineControls({ line }: { line: SummaryLine }) {
  const { increment, decrement, removeLine } = useOrder();
  const label = lineLabel(line);

  return (
    <div className="mt-2 flex items-start justify-end gap-2">
      <QuantityStepper
        quantity={line.quantity}
        onIncrement={() => increment(line.key)}
        onDecrement={() => decrement(line.key)}
        itemName={label}
      />
      <button
        type="button"
        aria-label={`Remove ${label} from order`}
        onClick={() => removeLine(line.key)}
        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors duration-200 hover:bg-danger/10 hover:text-danger"
      >
        <Trash2 aria-hidden="true" className="size-5" />
      </button>
    </div>
  );
}

export default function OrderSummary({ summary, editable = false }: OrderSummaryProps) {
  return (
    <div>
      <ul className="divide-y divide-line/70">
        {summary.lines.map((line) => (
          <li key={line.key} className="py-4 first:pt-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 break-words">
                <p className="font-medium text-ink">
                  {line.itemName}
                  {line.variantName && <span className="text-muted"> ({line.variantName})</span>}
                </p>
                {line.addOnNames.length > 0 && (
                  <p className="mt-0.5 text-sm text-muted">+ {line.addOnNames.join(', ')}</p>
                )}
                <p className="mt-0.5 text-sm text-muted tabular-nums">
                  {line.quantity} × {formatINR(line.unitPrice)}
                </p>
              </div>
              <p className="shrink-0 font-sans font-semibold text-ink tabular-nums">{formatINR(line.lineTotal)}</p>
            </div>
            {editable && <LineControls line={line} />}
          </li>
        ))}
      </ul>

      <OrnamentRule className="mt-1 text-brass" />
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className="text-ink">
          <span className="font-serif text-xl font-semibold">Total</span>{' '}
          <span className="text-sm text-muted tabular-nums">({itemCountLabel(summary.itemCount)})</span>
        </p>
        {/* Forest on white 9.7:1, on paper 9.4:1. */}
        <p className="font-sans text-2xl font-bold text-forest tabular-nums">{formatINR(summary.orderTotal)}</p>
      </div>
    </div>
  );
}
