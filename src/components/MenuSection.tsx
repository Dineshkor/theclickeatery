// A menu category: icon in a brass ring, Fraunces title and a brass ornament rule (echoing the
// printed menu), optional note, direct items, then each subcategory (Req 3.1). The section id
// comes from `sectionId` so CategoryNav can scroll to and observe it; `scroll-mt-20` (80px)
// clears the sticky chip bar (about 61px: 44px chips, 16px padding, 1px border).

import { useId } from 'react';
import type { Category, MenuItem } from '../domain/types';
import { CategoryIcon } from './categoryIcons';
import { sectionId } from './CategoryNav';
import { OrnamentRule } from './decor';
import MenuItemRow from './MenuItemRow';

export interface MenuSectionProps {
  category: Category;
  onChooseOptions: (item: MenuItem) => void;
  /** Position on the page, used only to stagger the fade-up entrance. */
  index?: number;
}

const STAGGER_MS = 50;
const MAX_DELAY_MS = 400;

const listClass = 'divide-y divide-line/70 rounded-2xl border border-line bg-card shadow-card';

export default function MenuSection({ category, onChooseOptions, index = 0 }: MenuSectionProps) {
  const headingId = useId();
  const items = category.items ?? [];
  const subcategories = category.subcategories ?? [];
  const delay = Math.min(index * STAGGER_MS, MAX_DELAY_MS);

  return (
    <section
      id={sectionId(category.id)}
      aria-labelledby={headingId}
      className="mt-10 scroll-mt-20 motion-safe:animate-fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-card text-forest shadow-card ring-1 ring-brass ring-offset-2 ring-offset-paper"
        >
          <CategoryIcon id={category.id} className="size-5" />
        </span>
        <h2
          id={headingId}
          className="min-w-0 font-serif text-2xl leading-tight font-semibold tracking-tight break-words text-forest sm:text-3xl"
        >
          {category.name}
        </h2>
        <OrnamentRule ornament="diamond" className="min-w-10 flex-1 text-brass" />
      </div>
      {category.note && <p className="mt-2 pl-14 text-sm text-muted italic">{category.note}</p>}

      {items.length > 0 && (
        <ul className={`mt-4 ${listClass}`}>
          {items.map((item) => (
            <MenuItemRow key={item.id} item={item} onChooseOptions={onChooseOptions} />
          ))}
        </ul>
      )}

      {subcategories.map((sub) => (
        <div key={sub.id} className="mt-6">
          <div className="flex items-center gap-2 pl-1">
            <CategoryIcon id={sub.id} className="size-4 shrink-0 text-forest" />
            {/* Forest on paper, 9.4:1. */}
            <h3 className="eyebrow text-forest">{sub.name}</h3>
            <span aria-hidden="true" className="h-px w-10 bg-brass" />
          </div>
          <ul className={`mt-2.5 ${listClass}`}>
            {sub.items.map((item) => (
              <MenuItemRow key={item.id} item={item} onChooseOptions={onChooseOptions} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
