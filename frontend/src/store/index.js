import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import casesReducer from './slices/casesSlice';
import peopleReducer from './slices/peopleSlice';
import organizationsReducer from './slices/organizationsSlice';
import intelligenceReducer from './slices/intelligenceSlice';
import evidenceReducer from './slices/evidenceSlice';
import uiReducer from './slices/uiSlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    cases: casesReducer,
    people: peopleReducer,
    organizations: organizationsReducer,
    intelligence: intelligenceReducer,
    evidence: evidenceReducer,
    ui: uiReducer
  }
});

export default store;
