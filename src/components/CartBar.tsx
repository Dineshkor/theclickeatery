// Floating pine bar at the bottom of the menu while the cart has items (Req 5.7, 5.8).
// Text pairs on pine: white 14.3:1, brass-light 7.8:1; badge pine on brass-light 7.8:1.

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
    // Inset from the screen edges and centred within max-w-2xl; lifted above the home indicator.
    <div className="no-print fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto max-w-2xl">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View cart, ${count}, ${total}`}
        // The focus outline sits inside the pine fill (brass-light, 7.8:1) so it stays visible.
        className="flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-2xl bg-pine py-2.5 pr-4 pl-3 text-white shadow-float transition-colors duration-200 hover:bg-forest focus-visible:outline-brass-light focus-visible:-outline-offset-4"
      >
        <span className="relative grid size-11 shrink-0 place-items-center rounded-full text-brass-light ring-1 ring-brass-light/60">
          <ShoppingBag aria-hidden="true" className="size-5" />
          <span
            key={summary.itemCount}
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-brass-light px-1 text-xs font-bold text-pine tabular-nums ring-2 ring-pine motion-safe:animate-pop"
          >
            {summary.itemCount}
          </span>
        </span>
        <span className="flex min-w-0 flex-col items-start text-left leading-tight">
          <span className="eyebrow text-brass-light tabular-nums">{count}</span>
          <span className="font-sans text-xl font-bold text-white tabular-nums">{total}</span>
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-1 font-bold">
          View cart
          <ChevronRight aria-hidden="true" className="size-5 text-brass-light" />
        </span>
      </button>
    </div>
  );
}
