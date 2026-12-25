// Checkout / "Your Order Summary" screen inspired by Screen 3 of the reference UI:
// Coral back chevron, centered heading, coral Table badge, editable item list with thumbnails,
// optional customer details card, payment summary breakdown, and sticky dual pill CTA footer.

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { ChevronLeft, CircleAlert, ConciergeBell, MessageCircle } from 'lucide-react';
import OrderSummary, { itemCountLabel } from '../components/OrderSummary';
import UnavailableNotice from '../components/UnavailableNotice';
import { NAME_MAX, NOTES_MAX, validatePhone } from '../domain/customer';
import { buildOrderMessage, createOrderReference } from '../domain/order';
import { formatINR } from '../domain/pricing';
import { buildWhatsAppUrl, isValidWhatsAppNumber } from '../domain/whatsapp';
import { useOrder } from '../state/OrderContext';

const STAFF_NOTICE = 'Online ordering is unavailable right now. Please order with our staff.';

const inputClass =
  'block min-h-12 w-full scroll-mb-48 rounded-2xl border border-line/80 bg-paper/70 px-4 py-2.5 text-base text-ink placeholder:text-muted/80 transition-[border-color,box-shadow,background-color] duration-150 hover:border-coral/40 focus:border-coral focus:bg-card focus:ring-2 focus:ring-coral/15 focus:outline-none aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/20';

const labelClass = 'block text-sm font-bold text-ink';

function Optional() {
  return <span className="font-normal text-muted">(optional)</span>;
}

const cardClass = 'rounded-3xl border border-line/70 bg-card p-5 shadow-card';

export default function CheckoutPage() {
  const { config, summary, table, customer, setCustomer, dishNotes, setLastOrder, removeUnavailable } =
    useOrder();
  const navigate = useNavigate();
  useEffect(() => removeUnavailable(), [removeUnavailable]);

  const nameId = useId();
  const phoneId = useId();
  const phoneHintId = useId();
  const phoneErrorId = useId();
  const notesId = useId();
  const notesCountId = useId();
  const detailsHeadingId = useId();

  const phoneRef = useRef<HTMLInputElement>(null);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const placingRef = useRef(false);

  useEffect(() => {
    window.scrollTo?.({ top: 0, behavior: 'auto' });
    const previousTitle = document.title;
    document.title = `Checkout – ${config.name}`;
    return () => {
      document.title = previousTitle;
    };
  }, [config.name]);

  const phoneResult = validatePhone(customer.phone);
  const showPhoneError = !phoneResult.ok && (phoneTouched || submitAttempted);
  const whatsappOk = isValidWhatsAppNumber(config.whatsappNumber);
  const canPlaceOrder = phoneResult.ok && whatsappOk;

  if (summary.itemCount === 0) return <Navigate to="/" replace />;

  function handleBack() {
    navigate('/', { state: { openCart: true } });
  }

  function placeOrder() {
    if (placingRef.current) return;
    placingRef.current = true;

    const placedAt = new Date();
    const reference = createOrderReference(placedAt, Math.random);
    const perDishNotes = summary.lines
      .filter((line) => Boolean(dishNotes[line.key]))
      .map((line) => {
        const variantPart = line.variantName ? ` (${line.variantName})` : '';
        return `${line.itemName}${variantPart}: ${dishNotes[line.key]}`;
      });
    const generalNote = customer.notes.trim();
    if (generalNote) perDishNotes.push(generalNote);
    const combinedNotes = perDishNotes.length > 0 ? perDishNotes.join('; ') : null;

    const message = buildOrderMessage({
      restaurantName: config.name,
      reference,
      placedAt,
      table,
      summary,
      name: customer.name.trim() || null,
      phone: phoneResult.ok ? phoneResult.value : null,
      notes: combinedNotes,
    });
    const url = buildWhatsAppUrl(config.whatsappNumber, message);

    const opened = window.open(url, '_blank');
    if (opened === null) {
      window.location.assign(url);
    } else {
      try {
        opened.opener = null;
      } catch {
        // Ignore cross-origin opener errors.
      }
    }

    setLastOrder({ reference, whatsappUrl: url, summary });
    navigate('/order-sent');
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitAttempted(true);
    if (!phoneResult.ok) {
      phoneRef.current?.focus();
      return;
    }
    if (!whatsappOk) return;
    placeOrder();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      setSubmitAttempted(true);
    }
  }

  const phoneDescribedBy = showPhoneError ? `${phoneErrorId} ${phoneHintId}` : phoneHintId;
  const notesLength = Array.from(customer.notes).length;

  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-20 border-b border-line/60 bg-paper/92 backdrop-blur-md">
        <div className="mx-auto grid max-w-2xl grid-cols-[auto_1fr_auto] items-center gap-2 px-3 py-3 sm:px-4">
          <button
            type="button"
            onClick={handleBack}
            aria-label="Back to cart"
            className="grid size-11 cursor-pointer place-items-center rounded-full bg-card text-coral shadow-card transition-transform hover:bg-coral-soft active:scale-95"
          >
            <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={2.5} />
          </button>

          <div className="text-center">
            <h1 className="text-lg leading-tight font-bold tracking-tight text-ink sm:text-xl">
              Review your order
            </h1>
            {table !== null && (
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-coral-text">
                <ConciergeBell aria-hidden="true" className="size-3.5 text-coral-bright" />
                Table {table}
              </p>
            )}
          </div>

          <span className="size-11" aria-hidden="true" />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-4">
        <UnavailableNotice className="mb-4" />
        <form noValidate onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
          {/* Order Items Card */}
          <section
            aria-label="Order summary"
            className={`${cardClass} motion-safe:animate-fade-up`}
            style={{ animationDelay: '30ms' }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-ink">Order Items</h2>
              <span className="rounded-full bg-coral-soft px-2.5 py-0.5 text-xs font-bold text-coral-text tabular-nums">
                {itemCountLabel(summary.itemCount)}
              </span>
            </div>
            <OrderSummary summary={summary} editable />
          </section>

          {/* Optional Customer Details Card */}
          <section
            aria-labelledby={detailsHeadingId}
            className={`mt-4 ${cardClass} motion-safe:animate-fade-up`}
            style={{ animationDelay: '70ms' }}
          >
            <h2 id={detailsHeadingId} className="text-base font-bold text-ink">
              Your details <span className="text-sm font-normal text-muted">(optional)</span>
            </h2>

            <div className="mt-4">
              <label htmlFor={nameId} className={labelClass}>
                Name <Optional />
              </label>
              <input
                id={nameId}
                type="text"
                autoComplete="name"
                maxLength={NAME_MAX}
                placeholder="Your name for the table"
                value={customer.name}
                onChange={(e) => setCustomer({ name: e.target.value })}
                className={`mt-1.5 ${inputClass}`}
              />
            </div>

            <div className="mt-4">
              <label htmlFor={phoneId} className={labelClass}>
                Phone number <Optional />
              </label>
              <input
                ref={phoneRef}
                id={phoneId}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="98765 43210"
                value={customer.phone}
                onChange={(e) => setCustomer({ phone: e.target.value })}
                onBlur={() => setPhoneTouched(true)}
                aria-invalid={showPhoneError}
                aria-describedby={phoneDescribedBy}
                className={`mt-1.5 ${inputClass}`}
              />
              {showPhoneError && !phoneResult.ok && (
                <p id={phoneErrorId} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger">
                  <CircleAlert aria-hidden="true" className="mt-px size-4 shrink-0" />
                  {phoneResult.error}
                </p>
              )}
              <p id={phoneHintId} className="mt-1.5 text-xs text-muted">
                So we can reach you about your order
              </p>
            </div>

            <div className="mt-4">
              <label htmlFor={notesId} className={labelClass}>
                Special instructions <Optional />
              </label>
              <textarea
                id={notesId}
                rows={3}
                maxLength={NOTES_MAX}
                placeholder="Less spicy, less salt, allergies, or extra plates..."
                value={customer.notes}
                onChange={(e) => setCustomer({ notes: e.target.value })}
                aria-describedby={notesCountId}
                className={`mt-1.5 resize-y ${inputClass}`}
              />
              <p className="mt-1.5 text-xs text-muted">
                Contains spices in savory dishes — mention spice tolerance or less salt here anytime.
              </p>
              <p id={notesCountId} className="mt-1 text-right text-xs text-muted tabular-nums">
                {notesLength}/{NOTES_MAX}
              </p>
            </div>
          </section>

          {/* Sticky bottom Payment Summary & dual pill action bar (Screen 3 style) */}
          <div className="sticky bottom-0 z-10 -mx-4 mt-5 border-t border-line/80 bg-paper/95 px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] backdrop-blur-md">
            {!whatsappOk && (
              <p
                role="alert"
                className="mb-3 flex items-start gap-2 rounded-2xl border border-l-4 border-line border-l-danger bg-card px-3 py-2.5 text-sm font-medium text-ink shadow-card"
              >
                <CircleAlert aria-hidden="true" className="mt-px size-4 shrink-0 text-danger" />
                {STAFF_NOTICE}
              </p>
            )}

            <div className="mb-3 flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold text-muted">Total Payment</span>
              <span className="text-xl font-bold text-coral tabular-nums">
                {formatINR(summary.orderTotal)}
              </span>
            </div>

            <div className="flex items-center gap-2 max-[359px]:flex-wrap">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-coral bg-card px-3.5 text-[13px] font-bold whitespace-nowrap text-coral transition-colors duration-150 hover:bg-coral-soft max-[359px]:w-full"
              >
                Add items
              </button>
              <button
                type="submit"
                disabled={!canPlaceOrder}
                className="inline-flex min-h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-coral px-4 text-[13.5px] font-bold whitespace-nowrap text-white shadow-card transition-colors duration-150 hover:bg-coral-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:bg-coral sm:text-sm"
              >
                <MessageCircle aria-hidden="true" className="size-4.5 shrink-0" />
                <span>Place order on WhatsApp</span>
              </button>
            </div>
            <p className="mt-2 text-center text-xs text-muted">
              You'll confirm and send the order in WhatsApp
            </p>
          </div>
        </form>
      </main>
    </div>
  );
}
