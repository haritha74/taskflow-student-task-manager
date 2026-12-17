import axios from 'axios';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api', timeout: 10000 });
export const taskService = {
  list: async () => (await api.get('/tasks')).data,
  create: async (task) => (await api.post('/tasks', task)).data,
  update: async (id, task) => (await api.put(`/tasks/${id}`, task)).data,
  remove: (id) => api.delete(`/tasks/${id}`),
  setStatus: async (id, status) => (await api.patch(`/tasks/${id}/status`, { status })).data
};
