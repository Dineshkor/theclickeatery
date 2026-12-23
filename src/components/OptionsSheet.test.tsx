import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import restaurant from '../config/restaurant.ts';
import { buildMenuIndex } from '../domain/menu.ts';
import type { MenuItem } from '../domain/types.ts';
import { OrderProvider, useOrder } from '../state/OrderContext.tsx';
import OptionsSheet from './OptionsSheet.tsx';

const index = buildMenuIndex(restaurant.menu);
const tandooriMomo = index.get('tandoori-momo')!;
const hakkaNoodles = index.get('hakka-noodles')!;
const manchow = index.get('manchow')!;

function CartProbe() {
  const { summary } = useOrder();
  return (
    <output data-testid="cart">
      {summary.lines
        .map((l) => `${l.quantity}x ${l.itemName}|${l.variantName ?? ''}|${l.addOnNames.join(',')}|${l.lineTotal}`)
        .join(';')}
    </output>
  );
}

function renderSheet(item: MenuItem | null, onClose = vi.fn()) {
  render(
    <OrderProvider>
      <OptionsSheet item={item} onClose={onClose} />
      <CartProbe />
    </OrderProvider>,
  );
  return { onClose };
}

const addButton = () => screen.getByRole('button', { name: /add to cart/i });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('OptionsSheet', () => {
  it('renders nothing when item is null', () => {
    renderSheet(null);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps Add to cart disabled until a variant is chosen, with a helper hint', async () => {
    renderSheet(tandooriMomo);
    expect(screen.getByRole('dialog', { name: 'Tandoori Momo' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /choose one/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /veg ₹130/i })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: /chicken ₹170/i })).not.toBeChecked();

    expect(addButton()).toBeDisabled();
    expect(addButton()).toHaveAccessibleDescription('Pick an option to continue');

    await userEvent.click(screen.getByRole('radio', { name: /chicken ₹170/i }));
    expect(addButton()).toBeEnabled();
    expect(screen.queryByText('Pick an option to continue')).not.toBeInTheDocument();
  });

  it('shows no add-ons for Tandoori Momo and sets the price from the selected variant', async () => {
    renderSheet(tandooriMomo);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: /veg/i }));
    expect(addButton()).toHaveAccessibleName('Add to cart · ₹130');

    await userEvent.click(screen.getByRole('radio', { name: /chicken/i }));
    expect(addButton()).toHaveAccessibleName('Add to cart · ₹170');
  });

  it('treats add-ons as optional for Hakka Noodles (₹100 to ₹160 with Egg and Chicken)', async () => {
    renderSheet(hakkaNoodles);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: /add extras \(optional\)/i })).toBeInTheDocument();
    expect(addButton()).toBeEnabled();
    expect(addButton()).toHaveAccessibleName('Add to cart · ₹100');

    await userEvent.click(screen.getByRole('checkbox', { name: /egg/i }));
    await userEvent.click(screen.getByRole('checkbox', { name: /chicken/i }));
    expect(addButton()).toHaveAccessibleName('Add to cart · ₹160');
  });

  it('adds the chosen selection to the cart and closes', async () => {
    const { onClose } = renderSheet(tandooriMomo);
    await userEvent.click(screen.getByRole('radio', { name: /chicken/i }));
    await userEvent.click(addButton());

    expect(screen.getByTestId('cart')).toHaveTextContent('1x Tandoori Momo|Chicken||170');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('resets the selection when the item changes', async () => {
    function Harness() {
      const [item, setItem] = useState<MenuItem | null>(tandooriMomo);
      return (
        <OrderProvider>
          <button type="button" onClick={() => setItem(hakkaNoodles)}>
            switch
          </button>
          <button type="button" onClick={() => setItem(tandooriMomo)}>
            back
          </button>
          <OptionsSheet item={item} onClose={() => {}} />
        </OrderProvider>
      );
    }
    render(<Harness />);
    await userEvent.click(screen.getByRole('radio', { name: /chicken/i }));
    expect(addButton()).toHaveAccessibleName('Add to cart · ₹170');

    fireEvent.click(screen.getByRole('button', { name: 'switch', hidden: true }));
    expect(await screen.findByRole('dialog', { name: 'Hakka Noodles' })).toBeInTheDocument();
    expect(addButton()).toHaveAccessibleName('Add to cart · ₹100');

    fireEvent.click(screen.getByRole('button', { name: 'back', hidden: true }));
    expect(await screen.findByRole('dialog', { name: 'Tandoori Momo' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /chicken/i })).not.toBeChecked();
    expect(addButton()).toBeDisabled();
  });

  it('stores per-line notes cleanly without duplicating and prunes when removed', async () => {
    function NoteHarness() {
      const { dishNotes, lines, removeLine } = useOrder();
      const [item, setItem] = useState<MenuItem | null>(manchow);
      return (
        <>
          <button type="button" onClick={() => setItem(manchow)}>
            reopen
          </button>
          <button type="button" onClick={() => lines[0] && removeLine(lines[0].key)}>
            remove-first
          </button>
          <output data-testid="notes">{JSON.stringify(dishNotes)}</output>
          <OptionsSheet item={item} onClose={() => setItem(null)} />
        </>
      );
    }
    render(
      <OrderProvider>
        <NoteHarness />
      </OrderProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Less spicy' }));
    await userEvent.click(addButton());
    expect(screen.getByTestId('notes')).toHaveTextContent('"manchow||":"Less spicy"');

    // Reopen and add again with the same chip: no duplicate note entry.
    await userEvent.click(screen.getByRole('button', { name: 'reopen' }));
    await userEvent.click(addButton());
    expect(screen.getByTestId('notes')).toHaveTextContent('"manchow||":"Less spicy"');

    // Removing the cart line automatically clears its note.
    await userEvent.click(screen.getByRole('button', { name: 'remove-first' }));
    expect(screen.getByTestId('notes')).toHaveTextContent('{}');
  });

  it('shows a clear message and disables Add to cart when the line is already at 20', async () => {
    function MaxHarness() {
      const { addItem } = useOrder();
      return (
        <>
          <button
            type="button"
            onClick={() => {
              for (let i = 0; i < 20; i++) addItem('manchow', { variantId: null, addOnIds: [] });
            }}
          >
            fill-20
          </button>
          <OptionsSheet item={manchow} onClose={() => {}} />
        </>
      );
    }
    render(
      <OrderProvider>
        <MaxHarness />
      </OrderProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'fill-20', hidden: true }));
    expect(await screen.findByText('Already at maximum (20) in your cart')).toBeInTheDocument();
    expect(addButton()).toBeDisabled();
  });
});
