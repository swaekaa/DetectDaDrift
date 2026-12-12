import api from './api.js';

export async function fetchDashboardStats() {
  const { data } = await api.get('/dashboard/stats');
  return data.data;
}

export async function fetchDashboardTrends(days = 14) {
  const { data } = await api.get('/dashboard/trends', { params: { days } });
  return data.data;
}

