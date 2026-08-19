import { createSlice } from '@reduxjs/toolkit';

const evidenceSlice = createSlice({
  name: 'evidence',
  initialState: {
    items: [],
    selected: null,
    filters: {
      status: '',
      case_id: '',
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
    setEvidence: (state, action) => {
      state.items = action.payload.evidence;
      state.pagination.total = action.payload.total;
      state.pagination.page = action.payload.page;
    },
    setSelectedEvidence: (state, action) => {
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
  setEvidence,
  setSelectedEvidence,
  clearError
} = evidenceSlice.actions;

export default evidenceSlice.reducer;
