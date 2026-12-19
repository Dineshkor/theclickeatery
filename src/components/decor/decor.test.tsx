import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import restaurant from '../../config/restaurant';
import { CategoryIcon, DEFAULT_CATEGORY_ICON, categoryIconFor } from '../categoryIcons';
import { MountainArt, OrnamentRule, PineSprig, RidgeDivider } from './index';

/** Renders `ui` and checks it draws an svg that assistive technology cannot reach. */
function expectHiddenSvg(ui: ReactElement) {
  const { container } = render(ui);
  const svg = container.querySelector('svg');
  expect(svg).not.toBeNull();
  expect(svg!.closest('[aria-hidden="true"]')).not.toBeNull();
}

describe('decorative SVG components', () => {
  it.each([
    ['MountainArt', <MountainArt className="h-10" />],
    ['RidgeDivider', <RidgeDivider className="h-10" />],
    ['OrnamentRule (leaf)', <OrnamentRule className="text-brass" />],
    ['OrnamentRule (diamond)', <OrnamentRule ornament="diamond" />],
    ['PineSprig', <PineSprig className="h-6" />],
  ])('%s renders an aria-hidden svg', (_name, ui) => {
    expectHiddenSvg(ui);
  });

  it('passes className through to the root element', () => {
    const { container } = render(<MountainArt className="text-brass h-12" />);
    expect(container.firstElementChild).toHaveClass('text-brass', 'h-12');
  });
});

describe('CategoryIcon', () => {
  const ids = restaurant.menu.flatMap((c) => [c.id, ...(c.subcategories ?? []).map((s) => s.id)]);

  it.each(ids)('renders an aria-hidden svg for "%s"', (id) => {
    expectHiddenSvg(<CategoryIcon id={id} className="h-5 w-5" />);
  });

  it('maps every config category and subcategory to a specific icon', () => {
    for (const id of ids) {
      expect(categoryIconFor(id), id).not.toBe(DEFAULT_CATEGORY_ICON);
    }
  });

  it('falls back to the default icon for an unknown id', () => {
    expect(categoryIconFor('not-a-category')).toBe(DEFAULT_CATEGORY_ICON);
    expect(categoryIconFor('constructor')).toBe(DEFAULT_CATEGORY_ICON);
    expectHiddenSvg(<CategoryIcon id="not-a-category" />);
  });
});
