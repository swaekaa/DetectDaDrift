import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'driftdetect_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(new Event('driftdetect:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export async function fetchHealthStatus() {
  const response = await api.get('/health');
  return response.data;
}

export default api;
