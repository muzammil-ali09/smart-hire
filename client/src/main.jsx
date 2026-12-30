import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './app/store';
import { injectStore } from './api/axiosInstance';
import { setCredentials, clearAuth } from './features/auth/authSlice';
import App from './App';
import ErrorBoundary from './components/common/ErrorBoundary';
import './index.css';

// Inject Redux store into Axios interceptor without circular imports
injectStore(store, {
  onTokenRefreshed: ({ accessToken, user }) => {
    store.dispatch(setCredentials({ accessToken, user }));
  },
  onAuthFailure: () => {
    store.dispatch(clearAuth());
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <Provider store={store}>
        <App />
      </Provider>
    </ErrorBoundary>
  </StrictMode>
);
