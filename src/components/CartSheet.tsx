// Cart bottom sheet: editable order lines with thumbnails and quick proceed to checkout.

import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { ConciergeBell, ShoppingBag } from 'lucide-react';
import { useOrder } from '../state/OrderContext';
import BottomSheet from './BottomSheet';
import OrderSummary from './OrderSummary';
import UnavailableNotice from './UnavailableNotice';

export default function CartSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { summary, table } = useOrder();
  const navigate = useNavigate();
  const isEmpty = summary.lines.length === 0;

  const browseRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open && isEmpty) browseRef.current?.focus();
  }, [open, isEmpty]);

  function handleProceed() {
    onClose();
    navigate('/checkout');
  }

  const footer = (
    <button
      type="button"
      onClick={handleProceed}
      disabled={isEmpty}
      className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-coral px-5 text-sm font-bold text-white shadow-card transition-colors duration-150 hover:bg-coral-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:bg-coral"
    >
      Proceed
    </button>
  );

  return (
    <BottomSheet open={open} onClose={onClose} title="Your order" footer={footer}>
      {table !== null && (
        <p className="mb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-coral-soft px-3 py-1 text-xs font-bold text-coral-text">
            <ConciergeBell aria-hidden="true" className="size-3.5 text-coral-bright" />
            Table {table}
          </span>
        </p>
      )}
      <UnavailableNotice className="mb-4" />
      {isEmpty ? (
        <div className="flex flex-col items-center py-8 text-center">
          <span
            aria-hidden="true"
            className="grid size-16 place-items-center rounded-full bg-card text-coral shadow-card"
          >
            <ShoppingBag className="size-7" strokeWidth={1.6} />
          </span>
          <p className="mt-4 text-lg font-bold text-ink">Your cart is empty</p>
          <p className="mt-1 text-sm text-muted">Tap any dish to view details or add it right away.</p>
          <button
            ref={browseRef}
            type="button"
            onClick={onClose}
            className="mt-5 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-coral bg-card px-5 text-sm font-bold text-coral transition-colors duration-150 hover:bg-coral hover:text-white"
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
