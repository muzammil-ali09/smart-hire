import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorBanner from '../components/common/ErrorBanner';

describe('ErrorBanner', () => {
  it('renders nothing when message and details are empty', () => {
    const { container } = render(<ErrorBanner message="" details={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders summary message and bullet list of field errors', () => {
    render(
      <ErrorBanner
        title="Validation failed"
        message="Please enter all required fields."
        details={[
          {
            field: 'email',
            label: 'Email address',
            message: 'Please enter a valid email address.',
          },
          {
            field: 'firstName',
            message: 'First name is required.',
          },
        ]}
      />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Validation failed');
    expect(alert).toHaveTextContent('Please enter all required fields.');
    expect(alert).toHaveTextContent('Email address: Please enter a valid email address.');
    expect(alert).toHaveTextContent('First name: First name is required.');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('calls onRetry when Retry button is clicked', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ErrorBanner message="Unable to connect to the server." onRetry={onRetry} />);

    await user.click(screen.getByRole('button', { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
