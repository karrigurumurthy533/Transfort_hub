import axios from 'axios';

export const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

axiosInstance.interceptors.request.use((config) => {
  const token = window.localStorage.getItem('transforthub-access-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});