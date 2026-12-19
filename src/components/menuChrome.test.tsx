import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import restaurant from '../config/restaurant';
import { OrderProvider } from '../state/OrderContext';
import CategoryNav, { sectionId } from './CategoryNav';
import Header from './Header';
import SearchBar from './SearchBar';

const categories = [
  { id: 'soups', name: 'Soups' },
  { id: 'salad', name: 'Salad' },
  { id: 'momo', name: 'Momo' },
];

function NavWithSections() {
  return (
    <>
      <CategoryNav categories={categories} />
      {categories.map((c) => (
        <section key={c.id} id={sectionId(c.id)}>
          <h2>{c.name}</h2>
        </section>
      ))}
    </>
  );
}

describe('Header', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    window.history.pushState({}, '', '/');
  });

  it('shows name, tagline and address from config, and the table badge when a table is stored', () => {
    window.history.pushState({}, '', '/?table=7');
    render(
      <OrderProvider>
        <Header />
      </OrderProvider>,
    );
    const header = screen.getByRole('banner');
    expect(screen.getByRole('heading', { level: 1, name: restaurant.name })).toBeInTheDocument();
    for (const part of restaurant.tagline.split('•')) {
      expect(header).toHaveTextContent(part.trim());
    }
    expect(screen.getByText(restaurant.address)).toBeInTheDocument();
    expect(screen.getByText('Table 7')).toBeInTheDocument();
  });

  it('shows no table badge when no table is stored', () => {
    window.history.pushState({}, '', '/');
    render(
      <OrderProvider>
        <Header />
      </OrderProvider>,
    );
    expect(screen.getByRole('heading', { level: 1, name: restaurant.name })).toBeInTheDocument();
    expect(screen.queryByText(/^Table /)).not.toBeInTheDocument();
  });
});

describe('CategoryNav', () => {
  const originalScrollIntoView = Element.prototype.scrollIntoView;
  const originalIO = globalThis.IntersectionObserver;

  afterEach(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView;
    globalThis.IntersectionObserver = originalIO;
  });

  it('starts with the first chip active, and a chip tap scrolls to its section and becomes active', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    render(<NavWithSections />);

    const nav = screen.getByRole('navigation', { name: 'Menu categories' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Soups' })).toHaveAttribute('aria-current', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'Momo' }));

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById(sectionId('momo')));
    expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'start' }));
    expect(screen.getByRole('button', { name: 'Momo' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Soups' })).not.toHaveAttribute('aria-current');
  });

  it('highlights the topmost section reported by the IntersectionObserver', () => {
    let callback: IntersectionObserverCallback | null = null;
    const observed: Element[] = [];
    class MockIO {
      constructor(cb: IntersectionObserverCallback) {
        callback = cb;
      }
      observe(el: Element) {
        observed.push(el);
      }
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    globalThis.IntersectionObserver = MockIO as unknown as typeof IntersectionObserver;

    render(<NavWithSections />);
    expect(observed.map((el) => el.id)).toEqual(categories.map((c) => sectionId(c.id)));

    const entry = (id: string, isIntersecting: boolean) =>
      ({ target: document.getElementById(sectionId(id))!, isIntersecting }) as unknown as IntersectionObserverEntry;

    act(() => {
      callback!([entry('soups', false), entry('salad', true), entry('momo', true)], {} as IntersectionObserver);
    });
    expect(screen.getByRole('button', { name: 'Salad' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Soups' })).not.toHaveAttribute('aria-current');

    act(() => {
      callback!([entry('salad', false)], {} as IntersectionObserver);
    });
    expect(screen.getByRole('button', { name: 'Momo' })).toHaveAttribute('aria-current', 'true');
  });
});

describe('SearchBar', () => {
  function Controlled({ onChange }: { onChange: (v: string) => void }) {
    const [value, setValue] = useState('');
    return (
      <SearchBar
        value={value}
        onChange={(v) => {
          onChange(v);
          setValue(v);
        }}
      />
    );
  }

  it('is labelled, reports typing, and the clear button empties and refocuses the field', async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);

    const input = screen.getByLabelText('Search dishes');
    expect(input).toHaveAttribute('type', 'search');
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();

    await userEvent.type(input, 'momo');
    expect(onChange).toHaveBeenLastCalledWith('momo');
    expect(input).toHaveValue('momo');

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(onChange).toHaveBeenLastCalledWith('');
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
  });
});
