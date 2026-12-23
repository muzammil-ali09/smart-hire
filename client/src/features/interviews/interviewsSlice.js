import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { interviewsApi } from '../../api/interviewsApi';
import { extractApiError } from '../../api/axiosInstance';

export const fetchStaffInterviews = createAsyncThunk(
  'interviews/fetchStaff',
  async (params, { rejectWithValue }) => {
    try {
      return await interviewsApi.listStaff(params);
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load interviews'));
    }
  }
);

export const fetchMyInterviews = createAsyncThunk(
  'interviews/fetchMine',
  async (params, { rejectWithValue }) => {
    try {
      return await interviewsApi.listMine(params);
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load interviews'));
    }
  }
);

const initialState = {
  list: [],
  currentInterview: null,
  meta: null,
  loading: false,
  error: null,
};

const interviewsSlice = createSlice({
  name: 'interviews',
  initialState,
  reducers: {
    setCurrentInterview(state, action) {
      state.currentInterview = action.payload;
    },
    clearInterviewsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStaffInterviews.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStaffInterviews.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.data || [];
        state.meta = action.payload.meta || null;
      })
      .addCase(fetchStaffInterviews.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to load interviews';
      })
      .addCase(fetchMyInterviews.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyInterviews.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.data || [];
        state.meta = action.payload.meta || null;
      })
      .addCase(fetchMyInterviews.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to load interviews';
      });
  },
});

export const { setCurrentInterview, clearInterviewsError } = interviewsSlice.actions;
export default interviewsSlice.reducer;
