import client from './client';
import type { DeezerArtistResult, Artist } from '../types/api';

// ── Public ───────────────────────────────────────────────────────────────────
export const getArtists = (): Promise<Artist[]> =>
  client.get('/api/artists').then((r) => r.data?.data ?? r.data);

export const getArtist = (id: number): Promise<Artist> =>
  client.get(`/api/artists/${id}`).then((r) => r.data?.data ?? r.data);

// ── Admin ────────────────────────────────────────────────────────────────────
export const searchArtists = (query: string): Promise<DeezerArtistResult[]> =>
  client.get('/api/admin/deezer/artists', { params: { query } }).then((r) => r.data?.data ?? r.data);

export const importArtist = (deezerArtistId: number): Promise<Artist> =>
  client.post('/api/admin/artists/import', { deezer_id: deezerArtistId }).then((r) => r.data?.data ?? r.data);
