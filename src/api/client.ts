import axios from 'axios';
import type { InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import { getAccessToken, getRefreshToken, setTokens, clearTokens } from '../auth/tokenStorage';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

const client = axios.create({
  baseURL: API_BASE,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

// ── Request: attach access token ──────────────────────────────────────────
client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Response: 401 → refresh → retry ──────────────────────────────────────
let isRefreshing = false;
let refreshQueue: { resolve: () => void; reject: (err: unknown) => void }[] = [];

function processQueue(error: unknown) {
  refreshQueue.forEach(({ resolve, reject }) => (error ? reject(error) : resolve()));
  refreshQueue = [];
}

client.interceptors.response.use(
  (res: AxiosResponse) => res,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || !error.config) return Promise.reject(error);

    const original = error.config as InternalAxiosRequestConfig & { _retried?: boolean };
    const status = error.response?.status;

    const isAuthUrl =
      original.url?.includes('/api/auth/login') ||
      original.url?.includes('/api/auth/refresh');

    if (status !== 401 || isAuthUrl || original._retried) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        refreshQueue.push({
          resolve: () => resolve(client(original)),
          reject,
        });
      });
    }

    original._retried = true;
    isRefreshing = true;

    try {
      const refreshToken = getRefreshToken();
      if (!refreshToken) throw new Error('No refresh token');

      const { data } = await axios.post(
        `${API_BASE}/api/auth/refresh`,
        { refresh_token: refreshToken },
        { headers: { Accept: 'application/json', 'Content-Type': 'application/json' } },
      );

      setTokens({
        token: data.token,
        refresh_token: data.refresh_token,
        user: data.user,
      });

      processQueue(null);

      original.headers.Authorization = `Bearer ${data.token}`;
      return client(original);
    } catch (refreshError) {
      processQueue(refreshError);
      clearTokens();

      window.dispatchEvent(new Event('auth:logout'));

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default client;

