import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { applicationsApi } from '../../api/applicationsApi';
import { extractApiError } from '../../api/axiosInstance';

export const fetchStaffApplications = createAsyncThunk(
  'applications/fetchStaff',
  async (params, { rejectWithValue }) => {
    try {
      return await applicationsApi.listStaff(params);
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load applications'));
    }
  }
);

export const fetchMyApplications = createAsyncThunk(
  'applications/fetchMine',
  async (params, { rejectWithValue }) => {
    try {
      return await applicationsApi.listMine(params);
    } catch (err) {
      return rejectWithValue(extractApiError(err, 'Failed to load applications'));
    }
  }
);

const initialState = {
  list: [],
  currentApplication: null,
  filters: {
    jobId: '',
    stage: '',
    q: '',
    includeWithdrawn: false,
  },
  meta: null,
  loading: false,
  error: null,
};

const applicationsSlice = createSlice({
  name: 'applications',
  initialState,
  reducers: {
    setApplicationFilters(state, action) {
      state.filters = { ...state.filters, ...action.payload };
    },
    setCurrentApplication(state, action) {
      state.currentApplication = action.payload;
    },
    clearApplicationsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchStaffApplications.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStaffApplications.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.data || [];
        state.meta = action.payload.meta || null;
      })
      .addCase(fetchStaffApplications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to load applications';
      })
      .addCase(fetchMyApplications.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyApplications.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload.data || [];
        state.meta = action.payload.meta || null;
      })
      .addCase(fetchMyApplications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to load applications';
      });
  },
});

export const { setApplicationFilters, setCurrentApplication, clearApplicationsError } =
  applicationsSlice.actions;
export default applicationsSlice.reducer;
