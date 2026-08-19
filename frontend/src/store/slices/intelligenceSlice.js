import { createSlice } from '@reduxjs/toolkit';

const intelligenceSlice = createSlice({
  name: 'intelligence',
  initialState: {
    items: [],
    selected: null,
    filters: {
      status: '',
      classification: '',
      search: ''
    },
    pagination: {
      page: 1,
      limit: 20,
      total: 0
    },
    loading: false,
    error: null
  },
  reducers: {
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
      state.pagination.page = 1;
    },
    setPagination: (state, action) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    setReports: (state, action) => {
      state.items = action.payload.reports;
      state.pagination.total = action.payload.total;
      state.pagination.page = action.payload.page;
    },
    setSelectedReport: (state, action) => {
      state.selected = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    }
  }
});

export const {
  setFilters,
  setPagination,
  setLoading,
  setError,
  setReports,
  setSelectedReport,
  clearError
} = intelligenceSlice.actions;

export default intelligenceSlice.reducer;
