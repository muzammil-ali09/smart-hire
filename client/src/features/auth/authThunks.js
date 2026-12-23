import { createAsyncThunk } from '@reduxjs/toolkit';
import { authApi } from '../../api/authApi';
import { extractApiError } from '../../api/axiosInstance';

export const bootstrapAuth = createAsyncThunk(
  'auth/bootstrap',
  async (_, { rejectWithValue }) => {
    try {
      const res = await authApi.refresh();
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Session expired'));
    }
  }
);

export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const res = await authApi.login(credentials);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Invalid email or password'));
    }
  }
);

export const registerUser = createAsyncThunk(
  'auth/register',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await authApi.register(payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Registration failed'));
    }
  }
);

export const acceptInvitation = createAsyncThunk(
  'auth/acceptInvitation',
  async (payload, { rejectWithValue }) => {
    try {
      const res = await authApi.acceptInvitation(payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to accept invitation'));
    }
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await authApi.logout();
      return true;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Logout failed'));
    }
  }
);

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const res = await authApi.me();
      return res.data.user;
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to fetch user'));
    }
  }
);
