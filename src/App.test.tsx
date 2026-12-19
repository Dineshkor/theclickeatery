import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import App from './App.tsx';
import restaurant from './config/restaurant.ts';
import { CART_STORAGE_KEY, serializeCart } from './domain/storage.ts';
import { LAST_ORDER_STORAGE_KEY, OrderProvider } from './state/OrderContext.tsx';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <OrderProvider>
        <App />
      </OrderProvider>
    </MemoryRouter>,
  );
}

describe('App routes', () => {
  it.each([
    // The menu page's h1 is the restaurant name in the header.
    ['/', restaurant.name],
    ['/qr', 'Table QR codes'],
  ])('renders the page for %s', (path, heading) => {
    renderAt(path);
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });

  it('renders the confirmation page for /order-sent when there is a last order', () => {
    const lines = [{ key: 'creamy-tomato||', itemId: 'creamy-tomato', variantId: null, addOnIds: [], quantity: 1 }];
    localStorage.setItem(CART_STORAGE_KEY, serializeCart(lines, null, Date.now()));
    sessionStorage.setItem(
      LAST_ORDER_STORAGE_KEY,
      JSON.stringify({ reference: 'CE-1842-K7Q', whatsappUrl: 'https://wa.me/918800409053?text=hi' }),
    );
    renderAt('/order-sent');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Almost done! Tap Send in WhatsApp' }),
    ).toBeInTheDocument();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('redirects /order-sent to the menu when there is no last order', () => {
    sessionStorage.clear();
    renderAt('/order-sent');
    expect(screen.getByRole('heading', { level: 1, name: restaurant.name })).toBeInTheDocument();
  });

  it('renders the checkout page for /checkout when the cart has items', () => {
    const lines = [{ key: 'creamy-tomato||', itemId: 'creamy-tomato', variantId: null, addOnIds: [], quantity: 1 }];
    localStorage.setItem(CART_STORAGE_KEY, serializeCart(lines, null, Date.now()));
    renderAt('/checkout');
    expect(screen.getByRole('heading', { level: 1, name: 'Review your order' })).toBeInTheDocument();
    localStorage.clear();
  });

  it('redirects unknown routes to the menu (Req 10.5)', () => {
    renderAt('/does-not-exist');
    expect(screen.getByRole('heading', { level: 1, name: restaurant.name })).toBeInTheDocument();
  });
});
