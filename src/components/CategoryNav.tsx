// Sticky "Categories" horizontal pill strip with thumbnails, visible right/left scroll arrows
// (matching the circular arrow controls), edge fade cues, and an all-categories grid sheet.

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react';
import BottomSheet from './BottomSheet';
import { CategoryIcon } from './categoryIcons';

export const sectionId = (id: string) => `section-${id}`;

const CLICK_LOCK_MS = 800;

function prefersReducedMotion(): boolean {
  try {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export interface CategoryNavItem {
  id: string;
  name: string;
  image?: string;
  count?: number;
}

export default function CategoryNav({ categories }: { categories: CategoryNavItem[] }) {
  const [activeId, setActiveId] = useState<string | null>(categories[0]?.id ?? null);
  const [gridOpen, setGridOpen] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef(new Map<string, HTMLButtonElement>());
  const lockUntil = useRef(0);

  const currentId = categories.some((c) => c.id === activeId) ? activeId : (categories[0]?.id ?? null);
  const idsKey = categories.map((c) => c.id).join('|');

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollerRef.current;
    if (!el) return;
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);
    const raf = requestAnimationFrame(updateScrollState);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(updateScrollState);
      ro.observe(el);
    }
    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [idsKey, updateScrollState]);

  useEffect(() => {
    if (currentId === null) return;
    const scroller = scrollerRef.current;
    const chip = chipRefs.current.get(currentId);
    if (!scroller || !chip || typeof scroller.scrollTo !== 'function') return;
    const left = chip.offsetLeft - (scroller.clientWidth - chip.offsetWidth) / 2;
    scroller.scrollTo({ left: Math.max(0, left), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [currentId]);

  useEffect(() => {
    if (idsKey === '' || typeof IntersectionObserver !== 'function') return;
    const ids = idsKey.split('|');
    const visible = new Set<string>();
    const byElement = new Map<Element, string>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = byElement.get(entry.target);
          if (!id) continue;
          if (entry.isIntersecting) visible.add(id);
          else visible.delete(id);
        }
        if (Date.now() < lockUntil.current) return;
        const top = ids.find((id) => visible.has(id));
        if (top) setActiveId(top);
      },
      { rootMargin: '-25% 0px -65% 0px' },
    );

    for (const id of ids) {
      const el = document.getElementById(sectionId(id));
      if (!el) continue;
      byElement.set(el, id);
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, [idsKey]);

  function handleClick(id: string) {
    setActiveId(id);
    setGridOpen(false);
    lockUntil.current = Date.now() + CLICK_LOCK_MS;
    const section = document.getElementById(sectionId(id));
    if (section && typeof section.scrollIntoView === 'function') {
      section.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function scrollByDirection(dir: -1 | 1) {
    const el = scrollerRef.current;
    if (!el || typeof el.scrollBy !== 'function') return;
    const amount = Math.max(200, Math.round(el.clientWidth * 0.72));
    el.scrollBy({ left: dir * amount, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  if (categories.length === 0) return null;

  return (
    <>
      <nav
        aria-label="Menu categories"
        className="sticky top-0 z-20 border-b border-line/60 bg-paper/95 pt-3 pb-2.5 backdrop-blur-md"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="font-display text-lg font-semibold tracking-tight text-ink">Categories</span>

            <div className="flex items-center gap-1.5">
              {/* Circular scroll buttons (swipe also works natively on phones). */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Scroll categories left"
                  onClick={() => scrollByDirection(-1)}
                  disabled={!canScrollLeft}
                  className="grid size-8 cursor-pointer place-items-center rounded-full border border-line bg-card text-ink transition-colors hover:border-coral hover:text-coral disabled:cursor-default disabled:opacity-35 disabled:hover:border-line disabled:hover:text-ink"
                >
                  <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={2.2} />
                </button>
                <button
                  type="button"
                  aria-label="Scroll categories right"
                  onClick={() => scrollByDirection(1)}
                  disabled={!canScrollRight}
                  className="grid size-8 cursor-pointer place-items-center rounded-full border border-line bg-card text-ink transition-colors hover:border-coral hover:text-coral disabled:cursor-default disabled:opacity-35 disabled:hover:border-line disabled:hover:text-ink"
                >
                  <ChevronRight aria-hidden="true" className="size-4" strokeWidth={2.2} />
                </button>
              </div>

              {categories.length > 3 && (
                <button
                  type="button"
                  aria-label="View all categories"
                  onClick={() => setGridOpen(true)}
                  className="inline-flex size-8 items-center justify-center rounded-xl text-coral transition-colors hover:bg-coral-soft"
                >
                  <LayoutGrid aria-hidden="true" className="size-4.5" strokeWidth={2.2} />
                </button>
              )}
            </div>
          </div>

          <div className="relative">
            <div
              ref={scrollerRef}
              className="no-scrollbar flex gap-2 overflow-x-auto scroll-smooth py-0.5 pr-6 [webkit-overflow-scrolling:touch]"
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
                    className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-2xl border pr-3.5 pl-1.5 text-sm font-semibold whitespace-nowrap transition-all duration-200 ${
                      active
                        ? 'border-coral bg-coral text-white shadow-card'
                        : 'border-line/70 bg-card text-ink shadow-card hover:border-coral/50 hover:bg-coral-soft/60'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`grid size-8 shrink-0 place-items-center overflow-hidden rounded-xl ${
                        active ? 'bg-white/20 text-white' : 'bg-paper text-coral'
                      }`}
                    >
                      {category.image ? (
                        <img src={category.image} alt="" className="size-full object-cover" loading="lazy" decoding="async" />
                      ) : (
                        <CategoryIcon id={category.id} className="size-4" />
                      )}
                    </span>
                    {category.name}
                  </button>
                );
              })}
            </div>

            {/* Subtle edge fades signal that more categories are scrollable off-screen. */}
            {canScrollLeft && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-paper via-paper/75 to-transparent"
              />
            )}
            {canScrollRight && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-paper via-paper/80 to-transparent"
              />
            )}
          </div>
        </div>
      </nav>

      <BottomSheet open={gridOpen} onClose={() => setGridOpen(false)} title="All Categories">
        <div className="grid grid-cols-2 gap-2.5">
          {categories.map((cat) => {
            const active = cat.id === currentId;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleClick(cat.id)}
                className={`flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-coral bg-coral-soft text-coral-text'
                    : 'border-line/70 bg-card text-ink hover:border-coral/40'
                }`}
              >
                <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-paper text-coral">
                  {cat.image ? (
                    <img src={cat.image} alt="" className="size-full object-cover" loading="lazy" />
                  ) : (
                    <CategoryIcon id={cat.id} className="size-5" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{cat.name}</span>
                  {cat.count !== undefined && (
                    <span className="block text-xs text-muted">{cat.count} items</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </>
  );
}
