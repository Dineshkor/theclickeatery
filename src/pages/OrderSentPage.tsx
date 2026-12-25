// Confirmation after the wa.me link opens. Restyled to match the lavender-white & coral UI.

import { useEffect, type CSSProperties } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { ConciergeBell, MessageCircle, Phone, Send } from 'lucide-react';
import OrderSummary, { itemCountLabel } from '../components/OrderSummary';
import Tagline from '../components/Tagline';
import { formatINR } from '../domain/pricing';
import { useOrder } from '../state/OrderContext';

function displayNumber(whatsappNumber: string): string {
  return whatsappNumber.length === 12 && whatsappNumber.startsWith('91')
    ? whatsappNumber.slice(2)
    : whatsappNumber;
}

const fadeUp = 'motion-safe:animate-fade-up';
const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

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
    window.scrollTo?.({ top: 0, behavior: 'auto' });
    const previousTitle = document.title;
    document.title = `Order sent – ${config.name}`;
    return () => {
      document.title = previousTitle;
    };
  }, [config.name]);

  if (lastOrder === null) return <Navigate to="/" replace />;

  const whatsappUrl = lastOrder.whatsappUrl;
  const sent = lastOrder.summary ?? summary;
  const shownNumber = displayNumber(config.whatsappNumber);

  function handleResend() {
    const opened = window.open(whatsappUrl, '_blank');
    if (opened === null) {
      window.location.assign(whatsappUrl);
    } else {
      try {
        opened.opener = null;
      } catch {
        // Ignore cross-origin opener errors.
      }
    }
  }

  function handleStartNew() {
    resetOrder();
    navigate('/', { replace: true });
  }

  return (
    <main className="mx-auto min-h-dvh max-w-2xl bg-paper px-4 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className={`flex flex-col items-center text-center ${fadeUp}`}>
        <span
          aria-hidden="true"
          className="grid size-24 place-items-center rounded-full bg-coral-soft"
        >
          <span className="grid size-16 place-items-center rounded-full bg-coral text-white shadow-card">
            <Send className="size-7 -translate-x-0.5 translate-y-0.5" strokeWidth={2} />
          </span>
        </span>
        <h1 className="mt-5 max-w-md text-2xl leading-tight font-bold tracking-tight text-ink sm:text-3xl">
          Almost done! Tap Send in WhatsApp
        </h1>
        <p className="mt-2.5 max-w-md text-sm text-muted">
          WhatsApp has opened with your order. Your order reaches the kitchen only after you press Send.
        </p>
      </div>

      {/* Ticket stub reference card */}
      <div className={`mx-auto mt-7 w-full max-w-sm ${fadeUp}`} style={delay(60)}>
        <div className="relative rounded-3xl border border-line/80 bg-card text-center shadow-card">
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
              <span className="inline-flex items-center gap-1.5 rounded-full bg-coral-soft px-3 py-1 text-xs font-bold text-coral-text">
                <ConciergeBell aria-hidden="true" className="size-3.5 text-coral-bright" />
                Table {table}
              </span>
            ) : (
              <span className="eyebrow text-muted">{config.name}</span>
            )}
            <span className="ml-auto flex flex-col items-end leading-tight">
              <span className="text-xs font-medium text-muted tabular-nums">
                {itemCountLabel(sent.itemCount)}
              </span>
              <span className="text-xl font-bold text-coral tabular-nums">
                {formatINR(sent.orderTotal)}
              </span>
            </span>
          </div>
        </div>
      </div>

      <section
        aria-label="Order summary"
        className={`mt-6 rounded-3xl border border-line/70 bg-card p-5 shadow-card ${fadeUp}`}
        style={delay(120)}
      >
        <h2 className="mb-3 text-base font-bold text-ink">Your order</h2>
        <OrderSummary summary={sent} />
      </section>

      <div className={`mt-6 flex flex-col gap-2.5 sm:flex-row ${fadeUp}`} style={delay(180)}>
        <button
          type="button"
          onClick={handleStartNew}
          className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-full border border-coral bg-card px-5 text-sm font-bold text-coral transition-colors duration-150 hover:bg-coral-soft"
        >
          Start new order
        </button>
        <button
          type="button"
          onClick={handleResend}
          className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-coral px-5 text-sm font-bold text-white shadow-card transition-colors duration-150 hover:bg-coral-hover"
        >
          <MessageCircle aria-hidden="true" className="size-4.5" />
          Resend on WhatsApp
        </button>
      </div>

      <p className="mt-5 text-center text-sm text-muted">
        WhatsApp didn't open? Call or WhatsApp us on{' '}
        <a
          href={`tel:+${config.whatsappNumber}`}
          className="inline-flex min-h-11 items-center gap-1 rounded-lg px-1.5 font-bold text-coral underline decoration-coral/40 decoration-1 underline-offset-4 transition-colors duration-150 hover:text-coral-hover"
        >
          <Phone aria-hidden="true" className="size-4" />
          {shownNumber}
        </a>
      </p>

      <footer className="mt-8 flex flex-col items-center gap-2 text-center">
        <p className="text-sm font-bold text-ink">{config.name}</p>
        <Tagline tagline={config.tagline} className="text-muted" />
      </footer>
    </main>
  );
}
