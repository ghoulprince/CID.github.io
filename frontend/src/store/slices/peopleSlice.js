import { createSlice } from '@reduxjs/toolkit';

const peopleSlice = createSlice({
  name: 'people',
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
    setPeople: (state, action) => {
      state.items = action.payload.people;
      state.pagination.total = action.payload.total;
      state.pagination.page = action.payload.page;
    },
    setSelectedPerson: (state, action) => {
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
  setPeople,
  setSelectedPerson,
  clearError
} = peopleSlice.actions;

export default peopleSlice.reducer;
