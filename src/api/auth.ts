import client from './client';
import type { AuthTokens, LoginCredentials } from '../types/api';

export const loginRequest = (credentials: LoginCredentials): Promise<AuthTokens> =>
  client.post('/api/auth/login', credentials).then((r) => r.data);

export const logoutRequest = (refresh_token?: string | null): Promise<void> =>
  client.post('/api/auth/logout', refresh_token ? { refresh_token } : {}).then((r) => r.data);


