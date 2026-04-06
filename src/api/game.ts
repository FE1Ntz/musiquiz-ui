import client from './client';
import type { GameState, GameSessionResource, AnswerResult, CreateGameParams, SubmitAnswerParams, CurrentRoundData } from '../types/api';

const BASE = '/api/games';

/** POST /api/games/single-player → { game_session, current_round, track_options } */
export interface CreateGameResponse {
  game_session: GameSessionResource;
  current_round: CurrentRoundData;
  track_options?: { id: number; title: string }[];
}

export const createGame = (params: CreateGameParams): Promise<CreateGameResponse> =>
  client.post(`${BASE}/single-player`, params).then((r) => r.data);

/** GET /api/games/{id} → { data: GameState } */
export const getGame = (id: number): Promise<GameState> =>
  client.get(`${BASE}/${id}`).then((r) => r.data.data);

/** GET /api/games/{id}/state → { data: GameState } */
export const getGameState = (id: number): Promise<GameState> =>
  client.get(`${BASE}/${id}/state`).then((r) => r.data.data);

/** POST /api/games/{id}/next-round → { game_session, current_round } */
export const nextRound = (id: number): Promise<CreateGameResponse> =>
  client.post(`${BASE}/${id}/next-round`).then((r) => r.data);

/** POST /api/games/{id}/answer → { correct, points_awarded, ... } */
export const submitAnswer = (id: number, params: SubmitAnswerParams): Promise<AnswerResult> =>
  client.post(`${BASE}/${id}/answer`, params).then((r) => r.data);

/** POST /api/games/{id}/finish → { game_session, message } */
export const finishGame = (id: number): Promise<{ game_session: GameSessionResource; message: string }> =>
  client.post(`${BASE}/${id}/finish`).then((r) => r.data);

