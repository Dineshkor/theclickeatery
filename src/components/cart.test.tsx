import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, type InitialEntry } from 'react-router';
import MenuPage from '../pages/MenuPage';
import { OrderProvider } from '../state/OrderContext';

class NoopIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

function renderApp(initialEntries: InitialEntry[] = ['/']) {
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <OrderProvider>
        <Routes>
          <Route path="/" element={<MenuPage />} />
          <Route path="/checkout" element={<h1>Checkout stub</h1>} />
        </Routes>
      </OrderProvider>
    </MemoryRouter>,
  );
}

async function addSoupsAndOpenCart(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Add Creamy Tomato' }));
  await user.click(screen.getByRole('button', { name: /add to cart/i }));
  await user.click(screen.getByRole('button', { name: 'Add Manchow' }));
  await user.click(screen.getByRole('button', { name: /add to cart/i }));
  await user.click(screen.getByRole('button', { name: 'View cart, 2 items, ₹150' }));
  return within(screen.getByRole('dialog', { name: 'Your order' }));
}

/** The list item for a dish inside the sheet. */
function lineFor(sheet: ReturnType<typeof within>, name: string) {
  return within(sheet.getByText(name).closest('li')!);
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

describe('CartBar and CartSheet', () => {
  it('hides the cart bar while the cart is empty', () => {
    renderApp();
    expect(screen.queryByRole('button', { name: /^View cart/ })).not.toBeInTheDocument();
  });

  it('shows the item count and total once items are added', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(screen.getByRole('button', { name: 'Add Creamy Tomato' }));
    await user.click(screen.getByRole('button', { name: /add to cart/i }));
    await user.click(screen.getByRole('button', { name: 'Add Manchow' }));
    await user.click(screen.getByRole('button', { name: /add to cart/i }));

    const bar = screen.getByRole('button', { name: 'View cart, 2 items, ₹150' });
    expect(within(bar).getByText('2 items')).toBeInTheDocument();
    expect(within(bar).getByText('₹150')).toBeInTheDocument();
    expect(within(bar).getByText('View cart')).toBeInTheDocument();
  });

  it('lists each line with quantity, unit price, line total and the order total', async () => {
    const user = userEvent.setup();
    renderApp();
    const sheet = await addSoupsAndOpenCart(user);

    const creamy = lineFor(sheet, 'Creamy Tomato');
    expect(creamy.getByText('1 × ₹80')).toBeInTheDocument();
    expect(creamy.getByText('₹80')).toBeInTheDocument();
    const manchow = lineFor(sheet, 'Manchow');
    expect(manchow.getByText('1 × ₹70')).toBeInTheDocument();
    expect(manchow.getByText('₹70')).toBeInTheDocument();

    expect(sheet.getByText('(2 items)')).toBeInTheDocument();
    expect(sheet.getByText('₹150')).toBeInTheDocument();
    expect(sheet.getByRole('button', { name: 'Proceed' })).toBeEnabled();
  });

  it('increments, decrements and removes lines from the sheet', async () => {
    const user = userEvent.setup();
    renderApp();
    const sheet = await addSoupsAndOpenCart(user);

    await user.click(sheet.getByRole('button', { name: 'Increase Creamy Tomato' }));
    expect(lineFor(sheet, 'Creamy Tomato').getByText('2 × ₹80')).toBeInTheDocument();
    expect(lineFor(sheet, 'Creamy Tomato').getByText('₹160')).toBeInTheDocument();
    expect(sheet.getByText('₹230')).toBeInTheDocument();
    expect(sheet.getByText('(3 items)')).toBeInTheDocument();

    await user.click(sheet.getByRole('button', { name: 'Decrease Creamy Tomato' }));
    expect(lineFor(sheet, 'Creamy Tomato').getByText('1 × ₹80')).toBeInTheDocument();
    expect(sheet.getByText('₹150')).toBeInTheDocument();

    await user.click(sheet.getByRole('button', { name: 'Remove Manchow from order' }));
    expect(sheet.queryByText('Manchow')).not.toBeInTheDocument();
    expect(sheet.getByText('(1 item)')).toBeInTheDocument();
  });

  it('shows the empty state and disables Proceed after removing everything', async () => {
    const user = userEvent.setup();
    renderApp();
    const sheet = await addSoupsAndOpenCart(user);

    await user.click(sheet.getByRole('button', { name: 'Remove Manchow from order' }));
    // At quantity 1 the stepper's minus button removes the line.
    await user.click(sheet.getByRole('button', { name: 'Remove Creamy Tomato' }));

    expect(screen.getByRole('dialog', { name: 'Your order' })).toBeInTheDocument();
    expect(sheet.getByText('Your cart is empty')).toBeInTheDocument();
    expect(sheet.getByRole('button', { name: 'Proceed' })).toBeDisabled();
    const browse = sheet.getByRole('button', { name: 'Browse menu' });
    expect(browse).toHaveFocus();

    await user.click(browse);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^View cart/ })).not.toBeInTheDocument();
  });

  it('navigates to checkout when Proceed is pressed', async () => {
    const user = userEvent.setup();
    renderApp();
    const sheet = await addSoupsAndOpenCart(user);

    await user.click(sheet.getByRole('button', { name: 'Proceed' }));
    expect(screen.getByRole('heading', { name: 'Checkout stub' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });

  it('opens the sheet automatically when navigated to with state.openCart', () => {
    renderApp([{ pathname: '/', state: { openCart: true } }]);
    const sheet = within(screen.getByRole('dialog', { name: 'Your order' }));
    expect(sheet.getByText('Your cart is empty')).toBeInTheDocument();
  });
});
