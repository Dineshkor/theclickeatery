// Menu category section rendering a responsive 2-column mobile food card grid
// (3 columns on tablet, 4 on desktop). Scroll margin clears the sticky category bar.

import { useId } from 'react';
import type { Category, MenuItem } from '../domain/types';
import { CategoryIcon } from './categoryIcons';
import { sectionId } from './CategoryNav';
import MenuItemRow from './MenuItemRow';

export interface MenuSectionProps {
  category: Category;
  onChooseOptions: (item: MenuItem) => void;
  index?: number;
}

const STAGGER_MS = 40;
const MAX_DELAY_MS = 280;

const gridClass = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4';

export default function MenuSection({ category, onChooseOptions, index = 0 }: MenuSectionProps) {
  const headingId = useId();
  const items = category.items ?? [];
  const subcategories = category.subcategories ?? [];
  const delay = Math.min(index * STAGGER_MS, MAX_DELAY_MS);
  const itemCount = items.length + subcategories.reduce((sum, s) => sum + s.items.length, 0);

  return (
    <section
      id={sectionId(category.id)}
      aria-labelledby={headingId}
      className="mt-7 scroll-mt-32 motion-safe:animate-fade-up"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-xl bg-coral-soft text-coral"
          >
            <CategoryIcon id={category.id} className="size-4" />
          </span>
          <h2
            id={headingId}
            className="min-w-0 truncate text-[1.35rem] leading-tight font-semibold tracking-tight text-ink sm:text-2xl"
          >
            {category.name}
          </h2>
        </div>
        <span className="shrink-0 text-xs font-semibold text-muted tabular-nums">
          {itemCount} {itemCount === 1 ? 'dish' : 'dishes'}
        </span>
      </div>
      {category.note && <p className="mt-1 pl-10.5 text-xs text-muted">{category.note}</p>}

      {items.length > 0 && (
        <ul className={`mt-3.5 ${gridClass}`}>
          {items.map((item) => (
            <MenuItemRow
              key={item.id}
              item={item}
              categoryId={category.id}
              onChooseOptions={onChooseOptions}
            />
          ))}
        </ul>
      )}

      {subcategories.map((sub) => (
        <div key={sub.id} className="mt-6">
          <div className="mb-3 flex items-center gap-2">
            <CategoryIcon id={sub.id} className="size-4 shrink-0 text-coral" />
            <h3 className="font-sans text-xs font-semibold tracking-[0.12em] text-ink uppercase">{sub.name}</h3>
            <span aria-hidden="true" className="h-px flex-1 bg-line" />
          </div>
          <ul className={gridClass}>
            {sub.items.map((item) => (
              <MenuItemRow
                key={item.id}
                item={item}
                categoryId={sub.id}
                onChooseOptions={onChooseOptions}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
