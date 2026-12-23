import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter } from 'react-router-dom';
import jobsReducer from '../features/jobs/jobsSlice';
import JobsBoardPage from '../pages/public/JobsBoardPage';
import { jobsApi } from '../api/jobsApi';

vi.mock('../api/jobsApi', () => ({
  jobsApi: {
    listPublic: vi.fn(),
  },
}));

const renderBoard = () => {
  const store = configureStore({
    reducer: { jobs: jobsReducer },
  });
  render(
    <Provider store={store}>
      <MemoryRouter>
        <JobsBoardPage />
      </MemoryRouter>
    </Provider>
  );
};

describe('JobsBoardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and renders public jobs', async () => {
    jobsApi.listPublic.mockResolvedValue({
      success: true,
      data: [
        {
          id: 'j1',
          slug: 'senior-react-dev',
          title: 'Senior React Developer',
          department: 'Engineering',
          location: 'Remote',
          workMode: 'remote',
          employmentType: 'full_time',
          skills: ['React', 'Tailwind'],
        },
      ],
      meta: { page: 1, totalPages: 1, total: 1, hasNextPage: false, hasPrevPage: false },
    });

    renderBoard();

    await waitFor(() => {
      expect(screen.getByText('Senior React Developer')).toBeInTheDocument();
      expect(screen.getByText('Engineering')).toBeInTheDocument();
      expect(screen.getByText('React')).toBeInTheDocument();
    });
  });

  it('submits search filters when user searches', async () => {
    const user = userEvent.setup();
    jobsApi.listPublic.mockResolvedValue({
      success: true,
      data: [],
      meta: { page: 1, totalPages: 0, total: 0, hasNextPage: false, hasPrevPage: false },
    });

    renderBoard();
    await waitFor(() => expect(jobsApi.listPublic).toHaveBeenCalledTimes(1));

    await user.type(screen.getByLabelText(/search jobs/i), 'Node.js');
    await user.click(screen.getByRole('button', { name: /^search$/i }));

    await waitFor(() => {
      expect(jobsApi.listPublic).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: 'Node.js', page: 1, limit: 12 })
      );
    });
  });
});
