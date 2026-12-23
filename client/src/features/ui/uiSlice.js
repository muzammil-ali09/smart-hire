import { createSlice } from '@reduxjs/toolkit';

let nextToastId = 1;

const initialState = {
  toasts: [],
  sidebarOpen: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    addToast: {
      reducer(state, action) {
        state.toasts.push(action.payload);
      },
      prepare({ type = 'info', title, message, duration = 4500 }) {
        return {
          payload: {
            id: nextToastId++,
            type,
            title,
            message,
            duration,
          },
        };
      },
    },
    removeToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen(state, action) {
      state.sidebarOpen = Boolean(action.payload);
    },
  },
});

export const { addToast, removeToast, toggleSidebar, setSidebarOpen } = uiSlice.actions;

export const showToast = (options) => addToast(options);

export default uiSlice.reducer;
