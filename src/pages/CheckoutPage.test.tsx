import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import restaurant from '../config/restaurant';
import { lineKey } from '../domain/cart';
import { CART_STORAGE_KEY, serializeCart } from '../domain/storage';
import type { CartLine, RestaurantConfig } from '../domain/types';
import { LAST_ORDER_STORAGE_KEY, OrderProvider } from '../state/OrderContext';
import CheckoutPage from './CheckoutPage';
import MenuPage from './MenuPage';

class NoopIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

function line(itemId: string, variantId: string | null, addOnIds: string[], quantity: number): CartLine {
  return { key: lineKey(itemId, { variantId, addOnIds }), itemId, variantId, addOnIds, quantity };
}

/** 2 x Creamy Tomato (₹160) + 1 x Tandoori Momo (Chicken) + Add Jhol (₹210) = ₹370, 3 items. */
function seedCart(table: string | null = '4') {
  const lines = [line('creamy-tomato', null, [], 2), line('tandoori-momo', 'chicken', ['add-jhol'], 1)];
  localStorage.setItem(CART_STORAGE_KEY, serializeCart(lines, table, Date.now()));
}

function renderApp(config: RestaurantConfig = restaurant) {
  render(
    <MemoryRouter initialEntries={['/checkout']}>
      <OrderProvider config={config}>
        <Routes>
          <Route path="/" element={<MenuPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order-sent" element={<h1>Order sent stub</h1>} />
        </Routes>
      </OrderProvider>
    </MemoryRouter>,
  );
}

const placeOrderButton = () => screen.getByRole('button', { name: 'Place order on WhatsApp' });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.pushState({}, '', '/');
  vi.stubGlobal('IntersectionObserver', NoopIntersectionObserver);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('CheckoutPage', () => {
  it('redirects to the menu when the cart is empty', () => {
    renderApp();
    expect(screen.queryByRole('heading', { name: 'Review your order' })).not.toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Search dishes' })).toBeInTheDocument();
  });

  it('shows the order lines, item count, total and table badge', () => {
    seedCart('4');
    renderApp();

    expect(screen.getByRole('heading', { level: 1, name: 'Review your order' })).toBeInTheDocument();
    expect(screen.getByText('Table 4')).toBeInTheDocument();
    expect(document.title).toBe(`Checkout – ${restaurant.name}`);

    const summary = within(screen.getByRole('region', { name: 'Order summary' }));
    expect(summary.getByText('Creamy Tomato')).toBeInTheDocument();
    expect(summary.getByText('2 × ₹80')).toBeInTheDocument();
    expect(summary.getByText('₹160')).toBeInTheDocument();
    expect(summary.getByText('Tandoori Momo')).toBeInTheDocument();
    expect(summary.getByText('+ Add Jhol')).toBeInTheDocument();
    expect(summary.getByText('₹210')).toBeInTheDocument();
    expect(summary.getByText('(3 items)')).toBeInTheDocument();
    expect(summary.getByText('₹370')).toBeInTheDocument();

    // No WhatsApp problem with the real config.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('has labelled optional fields and keeps Place order enabled when they are empty', () => {
    seedCart();
    renderApp();

    expect(screen.getByLabelText('Name (optional)')).toHaveAttribute('maxLength', '50');
    const phone = screen.getByLabelText('Phone number (optional)');
    expect(phone).toHaveAttribute('inputMode', 'tel');
    expect(phone).toHaveAttribute('type', 'tel');
    expect(screen.getByLabelText('Special instructions (optional)')).toHaveAttribute('maxLength', '200');
    expect(placeOrderButton()).toBeEnabled();
  });

  it('shows the phone error after blur and disables Place order for an invalid number', async () => {
    const user = userEvent.setup();
    seedCart();
    renderApp();
    const phone = screen.getByLabelText('Phone number (optional)');

    await user.type(phone, '12345');
    expect(placeOrderButton()).toBeDisabled();
    expect(screen.queryByText(/Enter a 10-digit mobile number/)).not.toBeInTheDocument();

    await user.tab();
    const error = screen.getByText(/Enter a 10-digit mobile number/);
    expect(phone).toHaveAttribute('aria-invalid', 'true');
    expect(phone.getAttribute('aria-describedby')).toContain(error.id);

    await user.clear(phone);
    await user.type(phone, '+91 98765 43210');
    expect(screen.queryByText(/Enter a 10-digit mobile number/)).not.toBeInTheDocument();
    expect(phone).toHaveAttribute('aria-invalid', 'false');
    expect(placeOrderButton()).toBeEnabled();
  });

  it('Back opens the cart sheet on the menu and keeps the typed name', async () => {
    const user = userEvent.setup();
    seedCart();
    renderApp();

    await user.type(screen.getByLabelText('Name (optional)'), 'Rahul');
    await user.click(screen.getByRole('button', { name: 'Back to cart' }));

    const sheet = screen.getByRole('dialog', { name: 'Your order' });
    await user.click(within(sheet).getByRole('button', { name: 'Proceed' }));

    expect(screen.getByRole('heading', { name: 'Review your order' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name (optional)')).toHaveValue('Rahul');
  });

  it('disables Place order and shows the staff notice when the WhatsApp number is invalid', () => {
    seedCart();
    renderApp({ ...restaurant, whatsappNumber: 'abc' });

    expect(placeOrderButton()).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Online ordering is unavailable right now. Please order with our staff.',
    );
  });
});

describe('CheckoutPage place order', () => {
  const REFERENCE_PATTERN = /CE-\d{4}-[A-HJKMNP-Z2-9]{3}/;

  function messageFrom(url: string): string {
    return new URL(url).searchParams.get('text') ?? '';
  }

  it('opens WhatsApp with the full order, stores lastOrder, keeps the cart and navigates', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockReturnValue({ opener: {} } as unknown as Window);
    seedCart('4');
    renderApp();

    const shownTotal = within(screen.getByRole('region', { name: 'Order summary' })).getByText('₹370');
    await user.type(screen.getByLabelText('Name (optional)'), 'Rahul');
    await user.type(screen.getByLabelText('Phone number (optional)'), '+91 98765-43210');
    await user.type(screen.getByLabelText('Special instructions (optional)'), 'Less spicy');
    await user.click(placeOrderButton());

    expect(openSpy).toHaveBeenCalledTimes(1);
    const [url, target] = openSpy.mock.calls[0] as [string, string];
    expect(target).toBe('_blank');
    expect(url.startsWith('https://wa.me/918800409053?text=')).toBe(true);

    const message = messageFrom(url);
    expect(message).toContain(restaurant.name);
    expect(message).toMatch(REFERENCE_PATTERN);
    expect(message).toContain('Table: 4');
    expect(message).toContain('2 x Creamy Tomato = ₹160');
    expect(message).toContain('1 x Tandoori Momo (Chicken) + Add Jhol = ₹210');
    expect(message).toContain(`*Total: ${shownTotal.textContent}* (3 items)`);
    expect(message).toContain('Name: Rahul');
    expect(message).toContain('Phone: 9876543210');
    expect(message).toContain('Note: Less spicy');

    expect(screen.getByRole('heading', { name: 'Order sent stub' })).toBeInTheDocument();

    const stored = JSON.parse(sessionStorage.getItem(LAST_ORDER_STORAGE_KEY) ?? 'null');
    expect(stored).toEqual({ reference: message.match(REFERENCE_PATTERN)?.[0], whatsappUrl: url });

    // The cart is kept until "Start new order" (Req 7.5).
    const cart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? 'null');
    expect(cart.lines).toHaveLength(2);
  });

  it('leaves out empty optional details from the message', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockReturnValue({ opener: {} } as unknown as Window);
    seedCart(null);
    renderApp();

    await user.click(placeOrderButton());

    const message = messageFrom(openSpy.mock.calls[0][0] as string);
    expect(message).not.toMatch(/^(Table|Name|Phone|Note):/m);
  });

  it('opens WhatsApp only once on a double click', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockReturnValue({ opener: {} } as unknown as Window);
    seedCart();
    renderApp();

    await user.dblClick(placeOrderButton());

    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Order sent stub' })).toBeInTheDocument();
  });

  it('falls back to location.assign when the pop-up is blocked', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null);
    seedCart();
    renderApp();

    // jsdom's Location.assign is non-configurable, so swap the whole location object instead.
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });

    await user.click(placeOrderButton());

    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledWith(openSpy.mock.calls[0][0]);
    expect(String(assign.mock.calls[0][0])).toMatch(/^https:\/\/wa\.me\/918800409053\?text=/);
    expect(sessionStorage.getItem(LAST_ORDER_STORAGE_KEY)).not.toBeNull();
    expect(screen.getByRole('heading', { name: 'Order sent stub' })).toBeInTheDocument();
  });
});
