import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import restaurant from '../config/restaurant';
import { buildMenuIndex } from '../domain/menu';
import { needsOptions } from '../domain/selection';
import { OrderProvider } from '../state/OrderContext';
import MenuPage from './MenuPage';

/** Item names in config order: category items first, then each subcategory's items. */
const allItemNames = restaurant.menu.flatMap((c) => [
  ...(c.items ?? []).map((i) => i.name),
  ...(c.subcategories ?? []).flatMap((s) => s.items.map((i) => i.name)),
]);

function renderMenu() {
  render(
    <MemoryRouter>
      <OrderProvider>
        <MenuPage />
      </OrderProvider>
    </MemoryRouter>,
  );
  return within(screen.getByRole('main'));
}

/** Names of the dishes shown, read from the Add buttons in the menu, in DOM order. */
function shownDishes(main: ReturnType<typeof renderMenu>) {
  return main
    .getAllByRole('button', { name: /^Add / })
    .map((b) => b.getAttribute('aria-label')!.replace(/^Add /, ''));
}

class NoopIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.pushState({}, '', '/');
  vi.stubGlobal('IntersectionObserver', NoopIntersectionObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('MenuPage', () => {
  it('is the first screen and renders every config item in order, with every category heading', () => {
    const main = renderMenu();
    expect(screen.getByRole('heading', { level: 1, name: restaurant.name })).toBeInTheDocument();
    expect(shownDishes(main)).toEqual(allItemNames);
    for (const category of restaurant.menu) {
      expect(main.getByRole('heading', { level: 2, name: category.name })).toBeInTheDocument();
      for (const sub of category.subcategories ?? []) {
        expect(main.getByRole('heading', { level: 3, name: sub.name })).toBeInTheDocument();
      }
    }
  });

  it('shows rupee prices, and both variant prices for Tandoori Momo', () => {
    renderMenu();
    const creamy = screen.getByText('Creamy Tomato').closest('li')!;
    expect(within(creamy).getByText('₹80')).toBeInTheDocument();

    const tandoori = within(screen.getByText('Tandoori Momo').closest('li')!);
    expect(tandoori.getByText('₹130')).toBeInTheDocument();
    expect(tandoori.getByText('₹170')).toBeInTheDocument();
  });

  it('renders Beverages last with its three subcategories, and Frappe / Iced Coffee needs options', () => {
    const main = renderMenu();
    const categoryHeadings = main.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(categoryHeadings.slice(-2)).toEqual(['Desserts', 'Beverages']);

    const beverages = within(main.getByRole('region', { name: 'Beverages' }));
    expect(
      beverages.getAllByRole('heading', { level: 3 }).map((h) => h.textContent),
    ).toEqual(['Hot Beverages', 'Tea Selection', 'Cold Beverages']);

    const chai = within(beverages.getByText('Masala Chai').closest('li')!);
    expect(chai.getByText('₹50')).toBeInTheDocument();

    const frappe = buildMenuIndex(restaurant.menu).get('frappe-iced-coffee');
    expect(frappe?.name).toBe('Frappe / Iced Coffee');
    expect(needsOptions(frappe!)).toBe(true);
  });

  it('adds a simple Desi Carbs item directly and shows a stepper that caps at 20', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole('button', { name: 'Add Plain Rice Bowl' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const stepper = screen.getByRole('group', { name: 'Quantity of Plain Rice Bowl' });
    expect(within(stepper).getByText('1')).toBeInTheDocument();
    const plus = screen.getByRole('button', { name: 'Increase Plain Rice Bowl' });
    expect(plus).toHaveFocus();
    expect(screen.queryByText('Maximum 20 per item')).not.toBeInTheDocument();

    for (let i = 0; i < 19; i++) await user.click(plus);
    expect(within(stepper).getByText('20')).toBeInTheDocument();
    expect(plus).toBeDisabled();
    expect(screen.getByText('Maximum 20 per item')).toBeInTheDocument();
  });

  it('removes the item when decreasing at 1 and returns to the Add button', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole('button', { name: 'Add Plain Rice Bowl' }));
    await user.click(screen.getByRole('button', { name: 'Increase Plain Rice Bowl' }));
    await user.click(screen.getByRole('button', { name: 'Decrease Plain Rice Bowl' }));
    await user.click(screen.getByRole('button', { name: 'Remove Plain Rice Bowl' }));

    expect(screen.queryByRole('group', { name: 'Quantity of Plain Rice Bowl' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Plain Rice Bowl' })).toHaveFocus();
  });

  it('opens the customization popup on + for dishes outside Desi Carbs and Desserts', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole('button', { name: 'Add Creamy Tomato' }));
    expect(screen.getByRole('dialog', { name: 'Creamy Tomato' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));

    await user.click(screen.getByRole('button', { name: 'Add Masala Chai' }));
    expect(screen.getByRole('dialog', { name: 'Masala Chai' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));

    // Desserts stay direct-add without opening a popup.
    await user.click(screen.getByRole('button', { name: 'Add Chocolate Brownie' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the options sheet for an item with variants', async () => {
    const user = userEvent.setup();
    renderMenu();

    await user.click(screen.getByRole('button', { name: 'Add Tandoori Momo' }));
    expect(screen.getByRole('dialog', { name: 'Tandoori Momo' })).toBeInTheDocument();
  });

  it('filters by search and shows a message when nothing matches', async () => {
    const user = userEvent.setup();
    const main = renderMenu();
    const search = screen.getByRole('searchbox', { name: 'Search dishes' });

    await user.type(search, 'paneer');
    const expected = [...buildMenuIndex(restaurant.menu).values()]
      .map((i) => i.name)
      .filter((n) => n.toLowerCase().includes('paneer'));
    expect(expected.length).toBeGreaterThan(0);
    expect(shownDishes(main)).toEqual(expected);

    await user.clear(search);
    await user.type(search, 'xyz');
    const status = main.getByRole('status');
    expect(within(status).getByText('No dishes found for “xyz”')).toBeInTheDocument();
    expect(main.queryAllByRole('button', { name: /^Add / })).toHaveLength(0);

    await user.click(within(status).getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');
    expect(shownDishes(main)).toEqual(allItemNames);
  });

  it('scopes variant price checks to the selected dietary filter', async () => {
    const user = userEvent.setup();
    const main = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Filter dishes' }));
    await user.click(screen.getByRole('button', { name: 'Non-Veg' }));
    await user.click(screen.getByRole('button', { name: 'Under ₹150' }));

    // Chicken Tandoori Momo (₹170) and Afgani Momo (₹180) exceed ₹150.
    expect(main.queryByRole('button', { name: 'Add Tandoori Momo' })).not.toBeInTheDocument();
    expect(main.queryByRole('button', { name: 'Add Afgani Momo' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Veg' }));
    // Veg Tandoori Momo (₹130) and Afgani Momo (₹140) are under ₹150.
    expect(main.getByRole('button', { name: 'Add Tandoori Momo' })).toBeInTheDocument();
    expect(main.getByRole('button', { name: 'Add Afgani Momo' })).toBeInTheDocument();
  });
});
