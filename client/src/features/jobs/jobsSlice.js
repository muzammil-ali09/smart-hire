import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { jobsApi } from '../../api/jobsApi';
import { extractApiError } from '../../api/axiosInstance';

export const fetchPublicJobs = createAsyncThunk(
  'jobs/fetchPublic',
  async (params, { rejectWithValue }) => {
    try {
      return await jobsApi.listPublic(params);
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load jobs'));
    }
  }
);

export const fetchStaffJobs = createAsyncThunk(
  'jobs/fetchStaff',
  async (params, { rejectWithValue }) => {
    try {
      return await jobsApi.listInternal(params);
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load jobs'));
    }
  }
);

const initialState = {
  publicList: [],
  staffList: [],
  currentJob: null,
  filters: {
    q: '',
    department: '',
    location: '',
    workMode: '',
    employmentType: '',
    experienceLevel: '',
  },
  meta: null,
  loading: false,
  error: null,
};

const jobsSlice = createSlice({
  name: 'jobs',
  initialState,
  reducers: {
    setJobFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    resetJobFilters(state) {
      state.filters = initialState.filters;
    },
    setCurrentJob(state, action) {
      state.currentJob = action.payload;
    },
    clearJobsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPublicJobs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPublicJobs.fulfilled, (state, action) => {
        state.loading = false;
        state.publicList = action.payload.data || [];
        state.meta = action.payload.meta || null;
      })
      .addCase(fetchPublicJobs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to load jobs';
      })
      .addCase(fetchStaffJobs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStaffJobs.fulfilled, (state, action) => {
        state.loading = false;
        state.staffList = action.payload.data || [];
        state.meta = action.payload.meta || null;
      })
      .addCase(fetchStaffJobs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to load jobs';
      });
  },
});

export const { setJobFilters, resetJobFilters, setCurrentJob, clearJobsError } = jobsSlice.actions;
export default jobsSlice.reducer;
