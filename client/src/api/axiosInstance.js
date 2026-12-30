import axios from 'axios';
import { getUserFriendlyError, USER_ERROR_MESSAGES } from '../utils/errorMessages';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
const REQUEST_TIMEOUT_MS = 30000;

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'SmartHire',
  },
  timeout: REQUEST_TIMEOUT_MS,
});

// Store reference injected from store/main to avoid circular dependency
let storeRef = null;
let authHandlers = {
  onTokenRefreshed: null,
  onAuthFailure: null,
};

export const injectStore = (store, handlers = {}) => {
  storeRef = store;
  authHandlers = { ...authHandlers, ...handlers };
};

const REFRESH_EXCLUDED_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/invitations/accept',
  '/auth/forgot-password',
  '/auth/reset-password',
];

const isExcludedFromRefresh = (url = '') =>
  REFRESH_EXCLUDED_PATHS.some((path) => url.includes(path));

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(token);
    }
  });
  failedQueue = [];
};

axiosInstance.interceptors.request.use(
  (config) => {
    const token = storeRef?.getState()?.auth?.accessToken;
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isExcludedFromRefresh(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return axiosInstance(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const res = await axios.post(
        `${BASE_URL}/auth/refresh`,
        {},
        {
          withCredentials: true,
          headers: { 'X-Requested-With': 'SmartHire' },
          timeout: REQUEST_TIMEOUT_MS,
        }
      );

      const { accessToken, user } = res.data?.data || {};
      if (!accessToken) {
        const sessionError = new Error(USER_ERROR_MESSAGES.SESSION_EXPIRED);
        sessionError.code = 'SESSION_EXPIRED';
        sessionError.response = {
          status: 401,
          data: {
            error: {
              code: 'SESSION_EXPIRED',
              message: USER_ERROR_MESSAGES.SESSION_EXPIRED,
            },
          },
        };
        throw sessionError;
      }

      if (authHandlers.onTokenRefreshed) {
        authHandlers.onTokenRefreshed({ accessToken, user });
      }

      processQueue(null, accessToken);
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return axiosInstance(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      if (authHandlers.onAuthFailure) {
        authHandlers.onAuthFailure();
      }
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export const extractApiError = (error, fallbackOrOptions) => {
  const options =
    typeof fallbackOrOptions === 'string'
      ? { fallback: fallbackOrOptions }
      : fallbackOrOptions || {};
  return getUserFriendlyError(error, options);
};

export default axiosInstance;
