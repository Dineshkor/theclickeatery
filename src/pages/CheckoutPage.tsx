// Checkout: read-only order summary, optional customer details and Place order
// (Req 6.1 to 6.10, 7.7, 9.4). The customer form lives in OrderContext so Back keeps it.

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { ArrowLeft, CircleAlert, MessageCircle } from 'lucide-react';
import { OrnamentRule, RidgeDivider } from '../components/decor';
import OrderSummary, { itemCountLabel } from '../components/OrderSummary';
import { NAME_MAX, NOTES_MAX, validatePhone } from '../domain/customer';
import { buildOrderMessage, createOrderReference } from '../domain/order';
import { formatINR } from '../domain/pricing';
import { buildWhatsAppUrl, isValidWhatsAppNumber } from '../domain/whatsapp';
import { useOrder } from '../state/OrderContext';

const STAFF_NOTICE = 'Online ordering is unavailable right now. Please order with our staff.';

// Focus: the global 2px forest outline is replaced by a forest border plus a 1px forest ring
// (a solid 2px forest edge, 9.4:1 on paper) and a soft halo. Invalid fields switch to danger.
// scroll-mb-48 keeps a focused field clear of the sticky action area when the browser scrolls to it.
const inputClass =
  'block min-h-12 w-full scroll-mb-48 rounded-xl border border-line bg-paper/40 px-3.5 py-2.5 text-base text-ink placeholder:text-muted transition-[border-color,box-shadow,background-color] duration-200 hover:border-muted/60 focus:border-forest focus:bg-card focus:shadow-[0_0_0_4px_rgb(31_77_51/0.12)] focus:ring-1 focus:ring-forest focus:outline-none aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger aria-[invalid=true]:focus:shadow-[0_0_0_4px_rgb(180_35_24/0.12)]';

const labelClass = 'block font-medium text-ink';

/** Small muted "(optional)" after a label; the label's text stays e.g. "Name (optional)". */
function Optional() {
  return <span className="font-normal text-muted">(optional)</span>;
}

// Cards share the menu's card language (design.md "Premium refresh": Cards).
const cardClass = 'rounded-2xl border border-line bg-card p-5 shadow-card';

export default function CheckoutPage() {
  const { config, summary, table, customer, setCustomer, setLastOrder } = useOrder();
  const navigate = useNavigate();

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
  // Blocks a double tap from opening WhatsApp twice.
  const placingRef = useRef(false);

  useEffect(() => {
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

  // The cart is kept until "Start new order" (Req 7.5), so placing an order never empties it here.
  if (summary.itemCount === 0) return <Navigate to="/" replace />;

  function handleBack() {
    navigate('/', { state: { openCart: true } });
  }

  /**
   * Builds the order message from the same summary shown on this page (Req 7.8), opens the
   * wa.me link, stores the last order and moves to the confirmation (Req 7.1 to 7.4).
   * Runs synchronously inside the submit event so pop-up blockers allow window.open.
   */
  function placeOrder() {
    if (placingRef.current) return;
    placingRef.current = true;

    const placedAt = new Date();
    const reference = createOrderReference(placedAt, Math.random);
    const message = buildOrderMessage({
      restaurantName: config.name,
      reference,
      placedAt,
      table,
      summary,
      name: customer.name.trim() || null,
      phone: phoneResult.ok ? phoneResult.value : null,
      notes: customer.notes.trim() || null,
    });
    const url = buildWhatsAppUrl(config.whatsappNumber, message);

    // 'noopener' would make window.open return null even on success, so detach the opener manually.
    const opened = window.open(url, '_blank');
    if (opened === null) {
      window.location.assign(url);
    } else {
      try {
        opened.opener = null;
      } catch {
        // Cross-origin or read-only opener: nothing more to do.
      }
    }

    setLastOrder({ reference, whatsappUrl: url });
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

  // Enter in a text field does not submit while Place order is disabled,
  // so treat it as a submit attempt to reveal the phone error.
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      setSubmitAttempted(true);
    }
  }

  const phoneDescribedBy = showPhoneError ? `${phoneErrorId} ${phoneHintId}` : phoneHintId;
  const notesLength = Array.from(customer.notes).length;

  return (
    <div className="min-h-dvh">
      {/*
       * Compact pine band like the menu hero (not sticky, so .grain's position: relative is safe).
       * Text on the band: paper 13.2:1 on pine; brass-light is 5.3:1 at worst on the forest glow.
       */}
      <header className="grain bg-pine bg-[radial-gradient(ellipse_80%_90%_at_50%_0%,rgb(31_77_51/0.8),transparent_75%)] text-paper [--grain-opacity:0.12]">
        <div className="mx-auto w-full max-w-2xl px-2 pt-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 font-bold text-paper transition-colors duration-200 hover:bg-paper/10 focus-visible:outline-brass-light"
          >
            <ArrowLeft aria-hidden="true" className="size-5 text-brass-light" />
            Back to cart
          </button>
        </div>
        <div className="mx-auto w-full max-w-2xl px-4 pt-3 pb-1 motion-safe:animate-fade-up">
          <p className="eyebrow break-words text-brass-light">{config.name}</p>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <h1 className="font-serif text-3xl leading-tight font-semibold tracking-tight text-paper sm:text-4xl">
              Review your order
            </h1>
            {table !== null && (
              <span className="eyebrow inline-flex items-center rounded-full border border-brass-light/70 bg-pine/60 px-4 py-1.5 text-brass-light">
                Table {table}
              </span>
            )}
          </div>
          <OrnamentRule ornament="diamond" className="mt-3 w-24 text-brass" />
        </div>
        <RidgeDivider className="-mb-px block h-6 w-full text-paper sm:h-10" />
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-2">

        <form noValidate onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
          <section
            aria-label="Order summary"
            className={`${cardClass} motion-safe:animate-fade-up`}
            style={{ animationDelay: '50ms' }}
          >
            <div className="mb-4 flex items-center gap-2">
              {/* Forest on white, 9.7:1. */}
              <h2 className="eyebrow text-forest">Your order</h2>
              <span aria-hidden="true" className="h-px w-10 bg-brass" />
            </div>
            <OrderSummary summary={summary} />
          </section>

          <section
            aria-labelledby={detailsHeadingId}
            className={`mt-5 ${cardClass} motion-safe:animate-fade-up`}
            style={{ animationDelay: '100ms' }}
          >
            <h2
              id={detailsHeadingId}
              className="font-serif text-2xl leading-tight font-semibold tracking-tight text-forest"
            >
              Your details{' '}
              <span className="font-sans text-base font-normal tracking-normal text-muted">(optional)</span>
            </h2>
            <OrnamentRule ornament="diamond" className="mt-2 w-20 text-brass" />

            <div className="mt-5">
              <label htmlFor={nameId} className={labelClass}>
                Name <Optional />
              </label>
              <input
                id={nameId}
                type="text"
                autoComplete="name"
                maxLength={NAME_MAX}
                value={customer.name}
                onChange={(e) => setCustomer({ name: e.target.value })}
                className={`mt-1.5 ${inputClass}`}
              />
            </div>

            <div className="mt-5">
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
                // Danger on white 6.2:1. The id stays on the <p> so aria-describedby reads the message.
                <p id={phoneErrorId} className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger">
                  <CircleAlert aria-hidden="true" className="mt-px size-4 shrink-0" />
                  {phoneResult.error}
                </p>
              )}
              <p id={phoneHintId} className="mt-1.5 text-sm text-muted">
                So we can reach you about your order
              </p>
            </div>

            <div className="mt-5">
              <label htmlFor={notesId} className={labelClass}>
                Special instructions <Optional />
              </label>
              <textarea
                id={notesId}
                rows={3}
                maxLength={NOTES_MAX}
                value={customer.notes}
                onChange={(e) => setCustomer({ notes: e.target.value })}
                aria-describedby={notesCountId}
                className={`mt-1.5 resize-y ${inputClass}`}
              />
              <p id={notesCountId} className="mt-1.5 text-right text-sm text-muted tabular-nums">
                {notesLength}/{NOTES_MAX}
              </p>
            </div>
          </section>

          {/*
           * Sticky action area. It stays in the normal flow, so at the end of the page it sits
           * below the last field instead of over it; inputs also get scroll-margin (above) so a
           * focused field is scrolled clear of it.
           */}
          <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-line bg-paper/85 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md">
            {!whatsappOk && (
              // Ink on white 15.6:1; the danger edge and icon mark it as a problem.
              <p
                role="alert"
                className="mb-3 flex items-start gap-2 rounded-xl border border-l-4 border-line border-l-danger bg-card px-3 py-2.5 text-sm font-medium text-ink shadow-card"
              >
                <CircleAlert aria-hidden="true" className="mt-px size-4 shrink-0 text-danger" />
                {STAFF_NOTICE}
              </p>
            )}
            <div className="mb-3 flex items-end justify-between gap-3">
              <div className="flex flex-col leading-tight">
                {/* Muted on paper 7.4:1; forest on paper 9.4:1. */}
                <span className="eyebrow text-muted">Total</span>
                <span className="font-sans text-2xl font-bold text-forest tabular-nums">
                  {formatINR(summary.orderTotal)}
                </span>
              </div>
              <span className="pb-1 text-sm text-muted tabular-nums">{itemCountLabel(summary.itemCount)}</span>
            </div>
            {/* White on pine 14.3:1, on forest (hover) 9.7:1. */}
            <button
              type="submit"
              disabled={!canPlaceOrder}
              className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-pine px-5 font-bold text-white shadow-card transition-colors duration-200 hover:bg-forest disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:bg-pine"
            >
              <MessageCircle aria-hidden="true" className="size-5 text-brass-light" />
              Place order on WhatsApp
            </button>
            <p className="mt-2 text-center text-sm text-muted">
              You'll confirm and send the order in WhatsApp
            </p>
          </div>
        </form>
      </main>
    </div>
  );
}
