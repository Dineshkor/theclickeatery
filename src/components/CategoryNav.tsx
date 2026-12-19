// Sticky, horizontally scrollable category chips (Req 3.4 to 3.6).
// Tapping a chip scrolls to its section; an IntersectionObserver highlights the section in view.
// MenuSection renders each section with id `sectionId(category.id)` and a `scroll-mt-*` class
// so the section heading is not hidden under this sticky bar.

import { useEffect, useRef, useState } from 'react';
import { CategoryIcon } from './categoryIcons';

export const sectionId = (id: string) => `section-${id}`;

/** How long observer updates are ignored after a chip tap, so a smooth scroll does not flicker the active chip. */
const CLICK_LOCK_MS = 800;

function prefersReducedMotion(): boolean {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export default function CategoryNav({ categories }: { categories: { id: string; name: string }[] }) {
  const [activeId, setActiveId] = useState<string | null>(categories[0]?.id ?? null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef(new Map<string, HTMLButtonElement>());
  const lockUntil = useRef(0);

  // When the list changes (search filtering), fall back to the first category if the active one is gone.
  const currentId = categories.some((c) => c.id === activeId) ? activeId : (categories[0]?.id ?? null);
  const idsKey = categories.map((c) => c.id).join('|');

  // Keep the active chip visible in the horizontal row. Only the row scrolls, so a page scroll in
  // progress is not interrupted.
  useEffect(() => {
    if (currentId === null) return;
    const scroller = scrollerRef.current;
    const chip = chipRefs.current.get(currentId);
    if (!scroller || !chip || typeof scroller.scrollTo !== 'function') return;
    const left = chip.offsetLeft - (scroller.clientWidth - chip.offsetWidth) / 2;
    scroller.scrollTo({ left: Math.max(0, left), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [currentId]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const ids = idsKey === '' ? [] : idsKey.split('|');
    const elements = ids
      .map((id) => document.getElementById(sectionId(id)))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        if (Date.now() < lockUntil.current) return;
        // Topmost intersecting section, in menu order.
        const top = ids.find((id) => visible.has(sectionId(id)));
        if (top !== undefined) setActiveId(top);
      },
      { rootMargin: '-120px 0px -60% 0px', threshold: 0 },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [idsKey]);

  function handleClick(id: string) {
    const reduced = prefersReducedMotion();
    setActiveId(id);
    lockUntil.current = reduced ? 0 : Date.now() + CLICK_LOCK_MS;
    const section = document.getElementById(sectionId(id));
    if (section && typeof section.scrollIntoView === 'function') {
      section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  }

  if (categories.length === 0) return null;

  return (
    <nav
      aria-label="Menu categories"
      className="no-print sticky top-0 z-20 border-b border-line/80 bg-paper/85 shadow-[0_6px_16px_-12px_rgb(20_48_31/0.35)] backdrop-blur-md"
    >
      <div
        ref={scrollerRef}
        className="mx-auto flex max-w-2xl flex-nowrap gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category) => {
          const active = category.id === currentId;
          return (
            <button
              key={category.id}
              ref={(el) => {
                if (el) chipRefs.current.set(category.id, el);
                else chipRefs.current.delete(category.id);
              }}
              type="button"
              aria-current={active ? 'true' : undefined}
              onClick={() => handleClick(category.id)}
              // Active: brass-light on pine, 7.8:1. Inactive: ink on card or paper-deep, 13.5:1 or more.
              className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-bold transition-colors duration-200 ${
                active
                  ? 'border-pine bg-pine text-brass-light'
                  : 'border-line bg-card text-ink hover:border-forest hover:bg-paper-deep'
              }`}
            >
              <CategoryIcon
                id={category.id}
                className={`size-4 shrink-0 ${active ? 'text-brass-light' : 'text-forest'}`}
              />
              {category.name}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
