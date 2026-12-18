import axios from 'axios';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 10000, withCredentials: true });
export const authService = {
  register: async (details) => (await api.post('/auth/register', details)).data,
  login: async (credentials) => (await api.post('/auth/login', credentials)).data,
  me: async () => (await api.get('/auth/me')).data,
  logout: () => api.post('/auth/logout')
};
export const taskService = {
  list: async () => (await api.get('/tasks')).data,
  create: async (task) => (await api.post('/tasks', task)).data,
  update: async (id, task) => (await api.put(`/tasks/${id}`, task)).data,
  remove: (id) => api.delete(`/tasks/${id}`),
  setStatus: async (id, status) => (await api.patch(`/tasks/${id}/status`, { status })).data
};
export const activityService = {
  list: async () => (await api.get('/tasks/activities')).data
};
export function apiErrorMessage(error, fallback = 'Request failed. Please try again.') {
  return error?.response?.data?.error?.message || error?.response?.data?.message || fallback;
}
