import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import restaurant from '../config/restaurant';
import { lineKey } from '../domain/cart';
import { buildMenuIndex } from '../domain/menu';
import { CART_STORAGE_KEY, restoreCart, serializeCart } from '../domain/storage';
import type { CartLine } from '../domain/types';
import { LAST_ORDER_STORAGE_KEY, OrderProvider } from '../state/OrderContext';
import MenuPage from './MenuPage';
import OrderSentPage from './OrderSentPage';

const WHATSAPP_URL = `https://wa.me/${restaurant.whatsappNumber}?text=New%20order`;
const REFERENCE = 'CE-1842-K7Q';
const HEADING = 'Almost done! Tap Send in WhatsApp';

function cartLine(itemId: string, variantId: string | null, addOnIds: string[], quantity: number): CartLine {
  return { key: lineKey(itemId, { variantId, addOnIds }), itemId, variantId, addOnIds, quantity };
}

const seededLines = [
  cartLine('tandoori-momo', 'chicken', [], 2),
  cartLine('creamy-tomato', null, [], 1),
];

function seed({ withLastOrder = true } = {}) {
  localStorage.setItem(CART_STORAGE_KEY, serializeCart(seededLines, '5', Date.now()));
  if (withLastOrder) {
    sessionStorage.setItem(
      LAST_ORDER_STORAGE_KEY,
      JSON.stringify({ reference: REFERENCE, whatsappUrl: WHATSAPP_URL }),
    );
  }
}

function renderAtOrderSent() {
  render(
    <MemoryRouter initialEntries={['/order-sent']}>
      <OrderProvider>
        <Routes>
          <Route path="/" element={<MenuPage />} />
          <Route path="/order-sent" element={<OrderSentPage />} />
        </Routes>
      </OrderProvider>
    </MemoryRouter>,
  );
}

function storedLines() {
  return restoreCart(localStorage.getItem(CART_STORAGE_KEY), Date.now(), buildMenuIndex(restaurant.menu))
    .lines;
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
  vi.restoreAllMocks();
});

describe('OrderSentPage', () => {
  it('shows the heading, reference, table, order summary and fallback number', () => {
    seed();
    renderAtOrderSent();

    expect(screen.getByRole('heading', { level: 1, name: HEADING })).toBeInTheDocument();
    expect(screen.getByText(REFERENCE)).toBeInTheDocument();
    expect(screen.getByText('Table 5')).toBeInTheDocument();

    const summary = within(screen.getByRole('region', { name: 'Order summary' }));
    expect(summary.getByText('Tandoori Momo')).toBeInTheDocument();
    expect(summary.getByText('₹340')).toBeInTheDocument();
    expect(summary.getByText('Creamy Tomato')).toBeInTheDocument();
    expect(summary.getByText('₹420')).toBeInTheDocument();

    const bare = restaurant.whatsappNumber.slice(2);
    const phone = screen.getByRole('link', { name: bare });
    expect(phone).toHaveAttribute('href', `tel:+${restaurant.whatsappNumber}`);
  });

  it('Resend reopens the stored WhatsApp URL and keeps the cart', async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockReturnValue({} as Window);
    seed();
    renderAtOrderSent();

    await user.click(screen.getByRole('button', { name: 'Resend on WhatsApp' }));

    expect(open).toHaveBeenCalledWith(WHATSAPP_URL, '_blank');
    expect(screen.getByRole('heading', { level: 1, name: HEADING })).toBeInTheDocument();
    expect(storedLines()).toEqual(seededLines);
  });

  it('Start new order clears the cart and last order and shows the menu', async () => {
    const user = userEvent.setup();
    seed();
    renderAtOrderSent();

    await user.click(screen.getByRole('button', { name: 'Start new order' }));

    expect(screen.getByRole('heading', { level: 1, name: restaurant.name })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^View cart/ })).not.toBeInTheDocument();
    expect(storedLines()).toEqual([]);
    expect(sessionStorage.getItem(LAST_ORDER_STORAGE_KEY)).toBeNull();
  });

  it('redirects to the menu when there is no last order', () => {
    seed({ withLastOrder: false });
    renderAtOrderSent();

    expect(screen.queryByRole('heading', { level: 1, name: HEADING })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: restaurant.name })).toBeInTheDocument();
  });
});
