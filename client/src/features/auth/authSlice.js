import { createSlice } from '@reduxjs/toolkit';
import {
  bootstrapAuth,
  loginUser,
  registerUser,
  acceptInvitation,
  logoutUser,
  fetchCurrentUser,
} from './authThunks';
import { USER_ERROR_MESSAGES } from '../../utils/errorMessages';

const initialState = {
  user: null,
  accessToken: null,
  status: 'idle', // 'idle' | 'bootstrapping' | 'authenticated' | 'unauthenticated'
  error: null,
  errorDetails: [],
  fieldErrors: {},
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      if (action.payload.accessToken !== undefined) {
        state.accessToken = action.payload.accessToken;
      }
      if (action.payload.user !== undefined) {
        state.user = action.payload.user;
      }
      state.status = state.accessToken ? 'authenticated' : 'unauthenticated';
      state.error = null;
      state.errorDetails = [];
      state.fieldErrors = {};
    },
    setUser(state, action) {
      state.user = action.payload;
    },
    clearAuth(state) {
      state.user = null;
      state.accessToken = null;
      state.status = 'unauthenticated';
      state.error = null;
      state.errorDetails = [];
      state.fieldErrors = {};
    },
    clearAuthError(state) {
      state.error = null;
      state.errorDetails = [];
      state.fieldErrors = {};
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(bootstrapAuth.pending, (state) => {
        state.status = 'bootstrapping';
      })
      .addCase(bootstrapAuth.fulfilled, (state, action) => {
        state.accessToken = action.payload.accessToken;
        state.user = action.payload.user;
        state.status = 'authenticated';
        state.error = null;
        state.errorDetails = [];
        state.fieldErrors = {};
      })
      .addCase(bootstrapAuth.rejected, (state) => {
        state.accessToken = null;
        state.user = null;
        state.status = 'unauthenticated';
      })
      .addCase(loginUser.pending, (state) => {
        state.error = null;
        state.errorDetails = [];
        state.fieldErrors = {};
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.accessToken = action.payload.accessToken;
        state.user = action.payload.user;
        state.status = 'authenticated';
        state.error = null;
        state.errorDetails = [];
        state.fieldErrors = {};
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.error = action.payload?.message || USER_ERROR_MESSAGES.GENERIC;
        state.errorDetails = action.payload?.details || [];
        state.fieldErrors = action.payload?.fieldErrors || {};
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.accessToken = action.payload.accessToken;
        state.user = action.payload.user;
        state.status = 'authenticated';
        state.error = null;
        state.errorDetails = [];
        state.fieldErrors = {};
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.error = action.payload?.message || USER_ERROR_MESSAGES.SAVE_FAILED;
        state.errorDetails = action.payload?.details || [];
        state.fieldErrors = action.payload?.fieldErrors || {};
      })
      .addCase(acceptInvitation.fulfilled, (state, action) => {
        state.accessToken = action.payload.accessToken;
        state.user = action.payload.user;
        state.status = 'authenticated';
        state.error = null;
        state.errorDetails = [];
        state.fieldErrors = {};
      })
      .addCase(acceptInvitation.rejected, (state, action) => {
        state.error = action.payload?.message || USER_ERROR_MESSAGES.SAVE_FAILED;
        state.errorDetails = action.payload?.details || [];
        state.fieldErrors = action.payload?.fieldErrors || {};
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.accessToken = null;
        state.status = 'unauthenticated';
        state.error = null;
        state.errorDetails = [];
        state.fieldErrors = {};
      })
      .addCase(logoutUser.rejected, (state) => {
        state.user = null;
        state.accessToken = null;
        state.status = 'unauthenticated';
        state.error = null;
        state.errorDetails = [];
        state.fieldErrors = {};
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { setCredentials, setUser, clearAuth, clearAuthError } = authSlice.actions;

export const selectAuth = (state) => state.auth;
export const selectCurrentUser = (state) => state.auth.user;
export const selectIsAuthenticated = (state) =>
  state.auth.status === 'authenticated' && Boolean(state.auth.accessToken);
export const selectAuthStatus = (state) => state.auth.status;

export default authSlice.reducer;
