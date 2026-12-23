// Order lines styled like Screen 3 of the reference UI: rounded food thumbnails,
// variant & add-on subtitle, coral line total, and coral - qty + stepper when editable.

import { Trash2 } from 'lucide-react';
import { formatINR } from '../domain/pricing';
import type { CartSummary, SummaryLine } from '../domain/types';
import { useOrder } from '../state/OrderContext';
import DishImage from './DishImage';
import QuantityStepper from './QuantityStepper';

export interface OrderSummaryProps {
  summary: CartSummary;
  editable?: boolean;
  showPaymentCard?: boolean;
}

export function itemCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'item' : 'items'}`;
}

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
    <div className="mt-2 flex items-center justify-end gap-1.5">
      <QuantityStepper
        compact
        showTrashIcon={false}
        quantity={line.quantity}
        onIncrement={() => increment(line.key)}
        onDecrement={() => decrement(line.key)}
        itemName={label}
      />
      <button
        type="button"
        aria-label={`Remove ${label} from order`}
        onClick={() => removeLine(line.key)}
        className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-danger/10 hover:text-danger"
      >
        <Trash2 aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

export default function OrderSummary({
  summary,
  editable = false,
  showPaymentCard = true,
}: OrderSummaryProps) {
  const { lines, menuIndex, dishNotes } = useOrder();

  return (
    <div>
      <ul className="divide-y divide-line/60">
        {summary.lines.map((line) => {
          const cartLine = lines.find((l) => l.key === line.key);
          const item = cartLine ? menuIndex.get(cartLine.itemId) : undefined;

          return (
            <li key={line.key} className="py-3.5 first:pt-0">
              <div className="flex items-start gap-3">
                <div className="size-16 shrink-0 overflow-hidden rounded-2xl bg-paper-deep shadow-sm sm:size-18">
                  <DishImage src={item?.image} alt="" iconClassName="size-5" />
                </div>

                <div className="min-w-0 flex-1 break-words">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-snug font-bold text-ink sm:text-[0.95rem]">
                        {line.itemName}
                        {line.variantName && (
                          <span className="font-medium text-muted"> ({line.variantName})</span>
                        )}
                      </p>
                      {line.addOnNames.length > 0 && (
                        <p className="mt-0.5 text-xs text-muted">+ {line.addOnNames.join(', ')}</p>
                      )}
                      {dishNotes[line.key] && (
                        <p className="mt-0.5 text-xs font-medium text-coral-text">
                          Note: {dishNotes[line.key]}
                        </p>
                      )}
                      <p className="mt-0.5 text-xs text-muted tabular-nums">
                        {line.quantity} × {formatINR(line.unitPrice)}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-bold text-coral tabular-nums sm:text-[0.95rem]">
                      {formatINR(line.lineTotal)}
                    </p>
                  </div>

                  {editable && <LineControls line={line} />}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {showPaymentCard && (
        <>
          <div className="mt-2 h-px w-full bg-line/80" />
          <div className="mt-3.5 flex items-baseline justify-between gap-3">
            <p className="text-ink">
              <span className="text-base font-bold">Total</span>{' '}
              <span className="text-xs font-medium text-muted tabular-nums">
                ({itemCountLabel(summary.itemCount)})
              </span>
            </p>
            <p className="text-xl font-bold text-coral tabular-nums">
              {formatINR(summary.orderTotal)}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
