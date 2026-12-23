import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import StageTransitionModal from '../components/applications/StageTransitionModal';

describe('StageTransitionModal', () => {
  it('shows only allowed normal transitions for recruiter', () => {
    render(
      <StageTransitionModal
        isOpen
        onClose={vi.fn()}
        application={{ id: 'a1', stage: 'Screening' }}
        userRole="recruiter"
        onSubmit={vi.fn()}
      />
    );

    const select = screen.getByLabelText(/new stage/i);
    const options = Array.from(select.querySelectorAll('option')).map((o) => o.value);
    expect(options).toEqual(['Shortlisted', 'Rejected']);
    expect(screen.queryByText(/Admin\/HR Override/i)).not.toBeInTheDocument();
  });

  it('requires justification notes when admin enables override', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <StageTransitionModal
        isOpen
        onClose={vi.fn()}
        application={{ id: 'a1', stage: 'Rejected' }}
        userRole="admin"
        onSubmit={onSubmit}
      />
    );

    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /update stage/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/notes are required/i);
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/override justification notes/i), 'Candidate re-evaluated');
    await user.click(screen.getByRole('button', { name: /update stage/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        override: true,
        notes: 'Candidate re-evaluated',
      })
    );
  });
});
