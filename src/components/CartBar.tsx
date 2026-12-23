// Floating bar at the bottom of the menu while the cart has items.

import { ChevronRight, ShoppingBag } from 'lucide-react';
import { formatINR } from '../domain/pricing';
import { useOrder } from '../state/OrderContext';
import { itemCountLabel } from './OrderSummary';

export default function CartBar({ onOpen }: { onOpen: () => void }) {
  const { summary } = useOrder();
  if (summary.itemCount === 0) return null;

  const count = itemCountLabel(summary.itemCount);
  const total = formatINR(summary.orderTotal);

  return (
    <div className="no-print fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-2xl">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View cart, ${count}, ${total}`}
        className="flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-full bg-coral py-2 pr-4 pl-2.5 text-white shadow-float transition-all duration-150 hover:bg-coral-hover active:scale-[0.99] focus-visible:outline-white focus-visible:-outline-offset-4"
      >
        <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-white/18 text-white">
          <ShoppingBag aria-hidden="true" className="size-5" />
          <span
            key={summary.itemCount}
            aria-hidden="true"
            className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] font-bold text-white tabular-nums ring-2 ring-coral motion-safe:animate-pop"
          >
            {summary.itemCount}
          </span>
        </span>
        <span className="flex min-w-0 flex-col items-start text-left leading-tight">
          <span className="text-xs font-semibold text-white/90 tabular-nums">{count}</span>
          <span className="text-lg font-bold text-white tabular-nums">{total}</span>
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-1 rounded-full bg-white/18 px-3.5 py-2 text-sm font-bold text-white">
          View cart
          <ChevronRight aria-hidden="true" className="size-4" />
        </span>
      </button>
    </div>
  );
}
