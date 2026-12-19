import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BottomSheet from './BottomSheet.tsx';

describe('BottomSheet', () => {
  it('renders a dialog labelled by its title, with children and footer, when open', () => {
    render(
      <BottomSheet open onClose={() => {}} title="Your cart" footer={<button type="button">Proceed</button>}>
        <p>Sheet body</p>
      </BottomSheet>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Your cart' });
    expect(dialog).toHaveAttribute('open');
    expect(screen.getByRole('heading', { level: 2, name: 'Your cart' })).toBeInTheDocument();
    expect(screen.getByText('Sheet body')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Proceed' })).toBeInTheDocument();
  });

  it('calls onClose when the close button is pressed', async () => {
    const onClose = vi.fn();
    render(
      <BottomSheet open onClose={onClose} title="Options">
        <p>Body</p>
      </BottomSheet>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when the backdrop (the dialog element itself) is clicked, not the content', () => {
    const onClose = vi.fn();
    render(
      <BottomSheet open onClose={onClose} title="Options">
        <p>Body</p>
      </BottomSheet>,
    );
    fireEvent.click(screen.getByText('Body'));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('dialog', { name: 'Options' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose on Escape (cancel event)', () => {
    const onClose = vi.fn();
    render(
      <BottomSheet open onClose={onClose} title="Options">
        <p>Body</p>
      </BottomSheet>,
    );
    fireEvent(screen.getByRole('dialog', { name: 'Options' }), new Event('cancel', { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows nothing when closed, and locks body scroll only while open', () => {
    const { rerender } = render(
      <BottomSheet open={false} onClose={() => {}} title="Hidden sheet">
        <p>Hidden body</p>
      </BottomSheet>,
    );
    expect(screen.queryByText('Hidden sheet')).not.toBeInTheDocument();
    expect(screen.queryByText('Hidden body')).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');

    rerender(
      <BottomSheet open onClose={() => {}} title="Hidden sheet">
        <p>Hidden body</p>
      </BottomSheet>,
    );
    expect(screen.getByText('Hidden body')).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    rerender(
      <BottomSheet open={false} onClose={() => {}} title="Hidden sheet">
        <p>Hidden body</p>
      </BottomSheet>,
    );
    expect(screen.queryByText('Hidden body')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
  });
});
