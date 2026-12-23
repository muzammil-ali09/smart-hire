import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import authReducer from '../features/auth/authSlice';
import ProtectedRoute from '../components/auth/ProtectedRoute';

const makeStore = (authState) =>
  configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: authState },
  });

const renderWithRouter = (store, allowedRoles) =>
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/protected']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/403" element={<div>Forbidden Page</div>} />
          <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
            <Route path="/protected" element={<div>Secret Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>
  );

describe('ProtectedRoute', () => {
  it('shows loading spinner while bootstrapping auth', () => {
    const store = makeStore({ user: null, accessToken: null, status: 'bootstrapping', error: null });
    renderWithRouter(store);
    expect(screen.getByText(/checking session/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users to /login', () => {
    const store = makeStore({ user: null, accessToken: null, status: 'unauthenticated', error: null });
    renderWithRouter(store);
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('redirects authenticated users with wrong role to /403', () => {
    const store = makeStore({
      user: { id: '1', role: 'candidate', email: 'c@example.com' },
      accessToken: 'tok',
      status: 'authenticated',
      error: null,
    });
    renderWithRouter(store, ['admin']);
    expect(screen.getByText('Forbidden Page')).toBeInTheDocument();
  });

  it('renders protected content for authorized users', () => {
    const store = makeStore({
      user: { id: '1', role: 'admin', email: 'a@example.com' },
      accessToken: 'tok',
      status: 'authenticated',
      error: null,
    });
    renderWithRouter(store, ['admin']);
    expect(screen.getByText('Secret Content')).toBeInTheDocument();
  });
});
