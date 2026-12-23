import { useEffect, useId, useRef } from 'react';
import type { MouseEvent, ReactNode, SyntheticEvent } from 'react';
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
 * Accessible bottom sheet built on the native modal `<dialog>`.
 * `showModal()` handles focus trapping, Escape, and page inertness.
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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const openRef = useRef(open);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    openRef.current = open;
    onCloseRef.current = onClose;
  });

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

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onCloseRef.current();
  }

  function handleClose() {
    if (openRef.current) onCloseRef.current();
  }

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
      className="fixed inset-x-0 top-auto bottom-0 mx-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-hidden rounded-t-[28px] bg-paper p-0 text-ink shadow-float open:flex open:flex-col sm:my-auto sm:max-h-[88dvh] sm:rounded-[28px] motion-safe:animate-sheet-up"
    >
      {open && (
        <div className="flex max-h-[92dvh] min-h-0 flex-1 flex-col sm:max-h-[88dvh]">
          {hideHeader ? (
            <h2 id={titleId} className="sr-only">
              {title}
            </h2>
          ) : (
            <>
              <div aria-hidden="true" className="flex justify-center bg-card pt-2.5">
                <span className="h-1.5 w-10 rounded-full bg-line" />
              </div>
              <header className="flex items-center justify-between gap-2 border-b border-line/70 bg-card px-5 pt-2 pb-3.5">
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
                  className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-paper text-ink transition-colors duration-150 hover:bg-paper-deep"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </header>
            </>
          )}
          <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${bodyClassName}`}>
            {children}
          </div>
          {footer && (
            <div className="border-t border-line/80 bg-paper/95 px-5 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] backdrop-blur-md">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
