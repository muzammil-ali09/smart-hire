import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import authReducer from '../features/auth/authSlice';
import uiReducer from '../features/ui/uiSlice';
import LoginPage from '../pages/auth/LoginPage';
import { authApi } from '../api/authApi';

vi.mock('../api/authApi', () => ({
  authApi: {
    login: vi.fn(),
  },
}));

function LocationDisplay() {
  const location = useLocation();
  return <div data-testid="location-display">{`${location.pathname}${location.search}`}</div>;
}

const renderLogin = (initialEntries = ['/login']) => {
  const store = configureStore({
    reducer: { auth: authReducer, ui: uiReducer },
  });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
  return store;
};

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders email, password inputs and submit button', () => {
    renderLogin();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('dispatches login and stores accessToken in Redux memory only', async () => {
    const user = userEvent.setup();
    authApi.login.mockResolvedValueOnce({
      success: true,
      data: {
        accessToken: 'jwt-in-memory-token',
        user: { id: 'u1', firstName: 'Ali', role: 'candidate', email: 'ali@example.com' },
      },
    });

    const store = renderLogin();
    await user.type(screen.getByLabelText(/email address/i), 'ali@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: 'ali@example.com',
        password: 'Password123!',
      });
      expect(store.getState().auth.accessToken).toBe('jwt-in-memory-token');
      expect(store.getState().auth.status).toBe('authenticated');
    });
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('displays error banner on failed login', async () => {
    const user = userEvent.setup();
    authApi.login.mockRejectedValueOnce({
      response: {
        status: 401,
        data: { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
      },
    });

    renderLogin();
    await user.type(screen.getByLabelText(/email address/i), 'bad@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
    });
  });

  it('redirects admin to /staff/dashboard instead of unauthorized /candidate/dashboard', async () => {
    const user = userEvent.setup();
    authApi.login.mockResolvedValueOnce({
      success: true,
      data: {
        accessToken: 'admin-jwt-token',
        user: { id: 'a1', firstName: 'Admin', role: 'admin', email: 'admin@example.com' },
      },
    });

    renderLogin([{ pathname: '/login', state: { from: { pathname: '/candidate/dashboard' } } }]);
    await user.type(screen.getByLabelText(/email address/i), 'admin@example.com');
    await user.type(screen.getByLabelText(/password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByTestId('location-display')).toHaveTextContent('/staff/dashboard');
    });
  });
});
