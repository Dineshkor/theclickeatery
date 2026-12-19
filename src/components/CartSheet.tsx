// Cart bottom sheet: editable order lines and the way to checkout (Req 5.3 to 5.6, 6.1).

import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { ShoppingBag } from 'lucide-react';
import { useOrder } from '../state/OrderContext';
import BottomSheet from './BottomSheet';
import OrderSummary from './OrderSummary';

export default function CartSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { summary, table } = useOrder();
  const navigate = useNavigate();
  const isEmpty = summary.lines.length === 0;

  // When the last line is removed, its buttons disappear. Keep focus inside the sheet.
  const browseRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open && isEmpty) browseRef.current?.focus();
  }, [open, isEmpty]);

  function handleProceed() {
    onClose();
    navigate('/checkout');
  }

  const footer = (
    // White on pine 14.3:1, on forest (hover) 9.7:1.
    <button
      type="button"
      onClick={handleProceed}
      disabled={isEmpty}
      className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-pine px-5 font-bold text-white shadow-card transition-colors duration-200 hover:bg-forest disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:bg-pine"
    >
      Proceed
    </button>
  );

  return (
    <BottomSheet open={open} onClose={onClose} title="Your order" footer={footer}>
      {table !== null && (
        <p className="mb-4">
          {/* Forest on paper-deep, 8.2:1. */}
          <span className="eyebrow inline-flex items-center rounded-full bg-paper-deep px-3 py-1.5 text-forest">
            Table {table}
          </span>
        </p>
      )}
      {isEmpty ? (
        <div className="flex flex-col items-center py-8 text-center">
          <span
            aria-hidden="true"
            className="grid size-16 place-items-center rounded-full bg-paper text-muted ring-1 ring-brass ring-offset-4 ring-offset-card"
          >
            <ShoppingBag className="size-7" strokeWidth={1.5} />
          </span>
          <p className="mt-5 font-serif text-xl font-semibold text-ink">Your cart is empty</p>
          <button
            ref={browseRef}
            type="button"
            onClick={onClose}
            className="mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-forest bg-card px-5 font-bold text-forest transition-colors duration-200 hover:bg-forest hover:text-white"
          >
            Browse menu
          </button>
        </div>
      ) : (
        <OrderSummary summary={summary} editable />
      )}
    </BottomSheet>
  );
}
