import api from './api.js';

export async function fetchDashboardStats() {
  const { data } = await api.get('/dashboard/stats');
  return data.data;
}

export async function fetchDashboardTrends(params = { range: '1m' }) {
  const query = typeof params === 'string' ? { range: params } : params;
  const { data } = await api.get('/dashboard/trends', { params: query });
  return data.data;
}

export async function seedDemoData() {
  const { data } = await api.post('/demo/seed');
  return data.data;
}

export async function clearDemoData() {
  const { data } = await api.delete('/demo/seed');
  return data.data;
}
