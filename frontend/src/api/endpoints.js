import api from './client';

export const authAPI = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  logout: () => api.post('/auth/logout'),
  changePassword: (oldPassword, newPassword) => api.post('/auth/change-password', { oldPassword, newPassword }),
  getCurrentUser: () => api.get('/auth/me')
};

export const casesAPI = {
  getAll: (filters) => api.get('/cases', { params: filters }),
  getById: (id) => api.get(`/cases/${id}`),
  create: (data) => api.post('/cases', data),
  update: (id, data) => api.put(`/cases/${id}`, data),
  addNote: (id, data) => api.post(`/cases/${id}/notes`, data),
  getNotes: (id) => api.get(`/cases/${id}/notes`),
  addInvestigator: (id, data) => api.post(`/cases/${id}/investigators`, data)
};

export const peopleAPI = {
  getAll: (filters) => api.get('/people', { params: filters }),
  getById: (id) => api.get(`/people/${id}`),
  create: (data) => api.post('/people', data),
  update: (id, data) => api.put(`/people/${id}`, data),
  addRelationship: (id, data) => api.post(`/people/${id}/relationships`, data)
};

export const organizationsAPI = {
  getAll: (filters) => api.get('/organizations', { params: filters }),
  getById: (id) => api.get(`/organizations/${id}`),
  create: (data) => api.post('/organizations', data),
  update: (id, data) => api.put(`/organizations/${id}`, data),
  addMember: (id, data) => api.post(`/organizations/${id}/members`, data)
};

export const intelligenceAPI = {
  getAll: (filters) => api.get('/intelligence', { params: filters }),
  getById: (id) => api.get(`/intelligence/${id}`),
  create: (data) => api.post('/intelligence', data),
  approve: (id, data) => api.post(`/intelligence/${id}/approve`, data),
  reject: (id, data) => api.post(`/intelligence/${id}/reject`, data)
};

export const evidenceAPI = {
  getAll: (filters) => api.get('/evidence', { params: filters }),
  getById: (id) => api.get(`/evidence/${id}`),
  create: (data) => api.post('/evidence', data),
  updateStatus: (id, status) => api.patch(`/evidence/${id}/status`, { status }),
  transfer: (id, data) => api.post(`/evidence/${id}/transfer`, data)
};

export const tipsAPI = {
  getAll: (filters) => api.get('/tips', { params: filters }),
  getById: (id) => api.get(`/tips/${id}`),
  submit: (data) => api.post('/tips', data),
  assign: (id, data) => api.patch(`/tips/${id}/assign`, data),
  review: (id, data) => api.patch(`/tips/${id}/review`, data)
};

export const mapAPI = {
  getMarkers: (filters) => api.get('/map', { params: filters }),
  getMarkerById: (id) => api.get(`/map/${id}`),
  createMarker: (data) => api.post('/map', data),
  approveMarker: (id) => api.patch(`/map/${id}/approve`),
  getCategories: () => api.get('/map/categories/list')
};

export const searchAPI = {
  globalSearch: (query, type) => api.get('/search', { params: { query, type } })
};

export const notificationsAPI = {
  getAll: (filters) => api.get('/notifications', { params: filters }),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch('/notifications/read/all')
};
