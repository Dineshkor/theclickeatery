// Confirmation after the wa.me link opens (Req 7.4 to 7.6). The cart stays intact until the
// customer taps Start new order, so Resend can reopen the same message (Req 7.5).

import { useEffect, type CSSProperties } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { MessageCircle, Phone, Send } from 'lucide-react';
import { MountainArt, OrnamentRule } from '../components/decor';
import OrderSummary, { itemCountLabel } from '../components/OrderSummary';
import Tagline from '../components/Tagline';
import { formatINR } from '../domain/pricing';
import { useOrder } from '../state/OrderContext';

/** "918800409053" -> "8800409053": drops the Indian country code from a 12-digit number. */
function displayNumber(whatsappNumber: string): string {
  return whatsappNumber.length === 12 && whatsappNumber.startsWith('91')
    ? whatsappNumber.slice(2)
    : whatsappNumber;
}

/** Staggered fade-up entrance (motion-safe only, Req 9.6). */
const fadeUp = 'motion-safe:animate-fade-up';
const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

/**
 * Half-circle notch cut into the ticket edge at the perforation. A paper-coloured circle is
 * centred on the card's outer edge and clipped to its inner half, so it covers the card border
 * there and leaves only its own border arc, which looks like a punched notch.
 */
function Notch({ side }: { side: 'left' | 'right' }) {
  const position =
    side === 'left'
      ? '-left-[13px] [clip-path:inset(0_0_0_50%)]'
      : '-right-[13px] [clip-path:inset(0_50%_0_0)]';
  return (
    <span
      aria-hidden="true"
      className={`absolute top-1/2 size-6 -translate-y-1/2 rounded-full border border-line bg-paper ${position}`}
    />
  );
}

export default function OrderSentPage() {
  const { lastOrder, summary, table, config, resetOrder } = useOrder();
  const navigate = useNavigate();

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `Order sent – ${config.name}`;
    return () => {
      document.title = previousTitle;
    };
  }, [config.name]);

  if (lastOrder === null) return <Navigate to="/" replace />;

  const whatsappUrl = lastOrder.whatsappUrl;
  const shownNumber = displayNumber(config.whatsappNumber);

  function handleResend() {
    // Same pattern as Checkout: 'noopener' would make window.open return null on success.
    const opened = window.open(whatsappUrl, '_blank');
    if (opened === null) {
      window.location.assign(whatsappUrl);
    } else {
      try {
        opened.opener = null;
      } catch {
        // Cross-origin or read-only opener: nothing more to do.
      }
    }
  }

  function handleStartNew() {
    // Both updates are batched into one render, so the final location is '/'.
    resetOrder();
    navigate('/', { replace: true });
  }

  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-4 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className={`flex flex-col items-center text-center ${fadeUp}`}>
        {/* Double brass ring: a faint outer halo around a solid inner ring. Decorative only. */}
        <span
          aria-hidden="true"
          className="grid size-28 place-items-center rounded-full bg-paper-deep/60 ring-1 ring-brass/30"
        >
          <span className="grid size-20 place-items-center rounded-full bg-card text-forest shadow-card ring-1 ring-brass">
            <Send className="size-9 -translate-x-0.5 translate-y-0.5" strokeWidth={1.5} />
          </span>
        </span>
        {/* Forest on paper 9.4:1. */}
        <h1 className="mt-6 max-w-md font-serif text-3xl leading-tight font-semibold tracking-tight text-forest sm:text-4xl">
          Almost done! Tap Send in WhatsApp
        </h1>
        <OrnamentRule className="mt-4 w-40 text-brass" />
        {/* Muted on paper 7.4:1. */}
        <p className="mt-4 max-w-md text-muted">
          WhatsApp has opened with your order. Your order reaches the kitchen only after you press Send.
        </p>
      </div>

      {/* Ticket stub: reference above a dashed perforation, table and totals below. */}
      <div className={`mx-auto mt-8 w-full max-w-sm ${fadeUp}`} style={delay(60)}>
        <div className="relative rounded-2xl border border-line bg-card text-center shadow-card">
          <div className="px-5 pt-5 pb-4">
            <p className="eyebrow text-muted">Order reference</p>
            <p className="mt-1.5 font-mono text-2xl font-bold tracking-[0.12em] break-all text-ink tabular-nums sm:text-3xl">
              {lastOrder.reference}
            </p>
          </div>

          <div aria-hidden="true" className="relative h-px">
            <span className="absolute inset-x-5 top-0 border-t-2 border-dashed border-line" />
            <Notch side="left" />
            <Notch side="right" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-5 text-left">
            {table !== null ? (
              // Forest on paper-deep 8.2:1.
              <span className="eyebrow inline-flex items-center rounded-full bg-paper-deep px-3 py-1.5 text-forest">
                Table {table}
              </span>
            ) : (
              <span className="eyebrow text-muted">{config.name}</span>
            )}
            <span className="ml-auto flex flex-col items-end leading-tight">
              <span className="eyebrow text-muted tabular-nums">{itemCountLabel(summary.itemCount)}</span>
              <span className="font-sans text-xl font-bold text-forest tabular-nums">
                {formatINR(summary.orderTotal)}
              </span>
            </span>
          </div>
        </div>
      </div>

      <section
        aria-label="Order summary"
        className={`mt-8 rounded-2xl border border-line bg-card p-5 shadow-card ${fadeUp}`}
        style={delay(120)}
      >
        <div className="mb-4 flex items-center gap-2">
          <h2 className="eyebrow text-forest">Your order</h2>
          <span aria-hidden="true" className="h-px w-10 bg-brass" />
        </div>
        <OrderSummary summary={summary} />
      </section>

      <div className={`mt-6 flex flex-col gap-3 ${fadeUp}`} style={delay(180)}>
        {/* White on pine 14.3:1, on forest (hover) 9.7:1. */}
        <button
          type="button"
          onClick={handleResend}
          className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-pine px-5 font-bold text-white shadow-card transition-colors duration-200 hover:bg-forest"
        >
          <MessageCircle aria-hidden="true" className="size-5 text-brass-light" />
          Resend on WhatsApp
        </button>
        <button
          type="button"
          onClick={handleStartNew}
          className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full border border-forest bg-card px-5 font-bold text-forest transition-colors duration-200 hover:bg-forest hover:text-white"
        >
          Start new order
        </button>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        WhatsApp didn't open? Call or WhatsApp us on{' '}
        <a
          href={`tel:+${config.whatsappNumber}`}
          className="inline-flex min-h-11 items-center gap-1 rounded-lg px-1.5 font-bold text-forest underline decoration-brass decoration-1 underline-offset-4 transition-colors duration-200 hover:text-forest-hover hover:decoration-forest"
        >
          <Phone aria-hidden="true" className="size-4" />
          {shownNumber}
        </a>
      </p>

      <footer className="mt-10 flex flex-col items-center gap-3 text-center">
        <MountainArt className="h-9 w-20 text-brass" />
        {/* Muted on paper 7.4:1. */}
        <Tagline tagline={config.tagline} className="text-muted" />
      </footer>
    </main>
  );
}
