import { useEffect, useId, useRef } from 'react';
import type { MouseEvent, ReactNode, SyntheticEvent } from 'react';
import { X } from 'lucide-react';
import { OrnamentRule } from './decor';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Accessible bottom sheet built on the native modal `<dialog>`.
 * `showModal()` provides focus trapping, Escape handling and inertness of the page (Req 9.5).
 * The slide-in animation only runs when the user has not asked for reduced motion (Req 9.6).
 */
export default function BottomSheet({ open, onClose, title, children, footer }: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Keep the latest values available to native event handlers without re-binding.
  const openRef = useRef(open);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    openRef.current = open;
    onCloseRef.current = onClose;
  });

  // Sync the `open` prop with the native dialog state.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [open]);

  // Lock page scroll while the sheet is open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Escape: let the parent decide, then the effect above closes the dialog.
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onCloseRef.current();
  }

  // The dialog closed natively (e.g. the browser ignored preventDefault on cancel).
  function handleClose() {
    if (openRef.current) onCloseRef.current();
  }

  // Clicks on the backdrop target the dialog element itself; content sits in an inner wrapper.
  function handleClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onCloseRef.current();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClose={handleClose}
      onClick={handleClick}
      className="fixed inset-x-0 top-auto bottom-0 mx-auto mb-0 max-h-[85dvh] w-full max-w-2xl overflow-hidden rounded-t-3xl bg-card p-0 text-ink shadow-float open:flex open:flex-col motion-safe:animate-sheet-up"
    >
      {open && (
        <div className="flex max-h-[85dvh] min-h-0 flex-1 flex-col">
          {/* Grab handle, decorative only: the sheet closes with the button, Escape or the backdrop. */}
          <div aria-hidden="true" className="flex justify-center pt-2.5">
            <span className="h-1.5 w-10 rounded-full bg-line" />
          </div>
          <header className="flex items-start justify-between gap-2 border-b border-line pt-1 pr-2 pb-3 pl-5">
            <div className="min-w-0 pt-2">
              <h2
                id={titleId}
                className="font-serif text-2xl leading-tight font-semibold tracking-tight break-words text-forest"
              >
                {title}
              </h2>
              <OrnamentRule ornament="diamond" className="mt-2 w-20 text-brass" />
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => onCloseRef.current()}
              className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors duration-150 hover:bg-paper-deep hover:text-ink"
            >
              <X aria-hidden="true" className="size-6" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
          {footer && (
            <div className="border-t border-line bg-card px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
