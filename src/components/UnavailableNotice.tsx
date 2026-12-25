// Tells the customer when a dish in their cart was switched off and removed.

import { CircleAlert, X } from 'lucide-react';
import { useOrder } from '../state/OrderContext';

export default function UnavailableNotice({ className = '' }: { className?: string }) {
  const { removedDishes, dismissRemovedDishes } = useOrder();
  if (removedDishes.length === 0) return null;
  const one = removedDishes.length === 1;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2 rounded-2xl border border-l-4 border-line border-l-danger bg-card py-2 pr-1 pl-3 text-sm font-medium text-ink shadow-card ${className}`}
    >
      <CircleAlert aria-hidden="true" className="mt-3 size-4 shrink-0 text-danger" />
      <p className="min-w-0 flex-1 py-2.5 break-words">
        Sorry, {removedDishes.join(', ')} {one ? 'is' : 'are'} not available right now, so we removed{' '}
        {one ? 'it' : 'them'} from your cart.
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={dismissRemovedDishes}
        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:bg-paper-deep"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
