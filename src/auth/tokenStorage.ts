import type { User } from '../types/api';

const KEYS = {
  access: 'auth_access_token',
  refresh: 'auth_refresh_token',
  user: 'auth_user',
} as const;

export function getAccessToken(): string | null {
  return localStorage.getItem(KEYS.access);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(KEYS.refresh);
}

export function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(KEYS.user);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setTokens(data: {
  token?: string;
  refresh_token?: string;
  user?: User;
}): void {
  if (data.token) localStorage.setItem(KEYS.access, data.token);
  if (data.refresh_token) localStorage.setItem(KEYS.refresh, data.refresh_token);
  if (data.user) localStorage.setItem(KEYS.user, JSON.stringify(data.user));
}

export function clearTokens(): void {
  localStorage.removeItem(KEYS.access);
  localStorage.removeItem(KEYS.refresh);
  localStorage.removeItem(KEYS.user);
}

