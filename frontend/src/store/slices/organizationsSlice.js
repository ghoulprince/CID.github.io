import { createSlice } from '@reduxjs/toolkit';

const organizationsSlice = createSlice({
  name: 'organizations',
  initialState: {
    items: [],
    selected: null,
    filters: {
      threat_level: '',
      status: '',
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
    setOrganizations: (state, action) => {
      state.items = action.payload.organizations;
      state.pagination.total = action.payload.total;
      state.pagination.page = action.payload.page;
    },
    setSelectedOrganization: (state, action) => {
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
  setOrganizations,
  setSelectedOrganization,
  clearError
} = organizationsSlice.actions;

export default organizationsSlice.reducer;
