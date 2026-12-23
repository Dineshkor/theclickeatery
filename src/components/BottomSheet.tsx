import { useEffect, useId, useRef } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { X } from 'lucide-react';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** When true, omits the standard header bar so the caller can render a full-bleed hero image. */
  hideHeader?: boolean;
  /** Surface color class for the scrolling body area. */
  bodyClassName?: string;
}

/**
 * Accessible mobile-first bottom sheet using a plain `position: fixed` overlay rather than
 * native `<dialog>.showModal()`. Works reliably across all iOS Safari versions (including
 * iPhone 12 Pro Max and iPhone 13) where `<dialog>` top-layer hit-testing, backdrop-filter,
 * and `dvh` sizing can swallow taps on footer buttons like "Add to cart".
 */
export default function BottomSheet({
  open,
  onClose,
  title,
  children,
  footer,
  hideHeader = false,
  bodyClassName = 'px-5 py-5',
}: BottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Lock page scroll, handle Escape, and restore focus to the opener on close.
  useEffect(() => {
    if (!open) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    // Move focus into the sheet for keyboard / screen-reader users without scrolling the page.
    sheetRef.current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  function handleBackdropClick(event: MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) onCloseRef.current();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 sm:items-center sm:p-4"
    >
      <div
        ref={sheetRef}
        tabIndex={-1}
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-paper text-ink shadow-float outline-none supports-[height:1dvh]:max-h-[90dvh] sm:max-h-[86vh] sm:rounded-[28px] sm:supports-[height:1dvh]:max-h-[88dvh] motion-safe:animate-sheet-up"
      >
        {hideHeader ? (
          <h2 id={titleId} className="sr-only">
            {title}
          </h2>
        ) : (
          <>
            <div aria-hidden="true" className="flex shrink-0 justify-center bg-card pt-2.5">
              <span className="h-1.5 w-10 rounded-full bg-line" />
            </div>
            <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line/70 bg-card px-5 pt-2 pb-3.5">
              <h2
                id={titleId}
                className="min-w-0 text-xl leading-tight font-bold tracking-tight break-words text-ink"
              >
                {title}
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => onCloseRef.current()}
                className="inline-flex size-10 shrink-0 touch-manipulation cursor-pointer items-center justify-center rounded-full bg-paper text-ink transition-colors duration-150 hover:bg-paper-deep"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </header>
          </>
        )}

        <div
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch] ${bodyClassName}`}
        >
          {children}
        </div>

        {footer && (
          <div className="relative z-10 shrink-0 border-t border-line/80 bg-paper px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] pointer-events-auto">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
