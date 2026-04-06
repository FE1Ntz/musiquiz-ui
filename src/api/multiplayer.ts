import client from './client';
import type {
  GameRoom,
  GamePlayer,
  CreateRoomParams,
  JoinRoomParams,
  CreateRoomResponse,
  JoinRoomResponse,
  MultiplayerAnswerResult,
  SubmitAnswerParams,
} from '../types/api';

const BASE = '/api/multiplayer/rooms';

// ── Player token management ──────────────────────────────────────────────────

const PLAYER_TOKEN_KEY = 'mp_player_token';
const PLAYER_ID_KEY = 'mp_player_id';

export function getPlayerToken(): string | null {
  return sessionStorage.getItem(PLAYER_TOKEN_KEY);
}

export function getPlayerId(): number | null {
  const v = sessionStorage.getItem(PLAYER_ID_KEY);
  return v ? Number(v) : null;
}

export function setPlayerSession(token: string, playerId: number) {
  sessionStorage.setItem(PLAYER_TOKEN_KEY, token);
  sessionStorage.setItem(PLAYER_ID_KEY, String(playerId));
}

export function setPlayerToken(token: string) {
  sessionStorage.setItem(PLAYER_TOKEN_KEY, token);
}

export function clearPlayerToken() {
  sessionStorage.removeItem(PLAYER_TOKEN_KEY);
  sessionStorage.removeItem(PLAYER_ID_KEY);
}

/** Returns headers with the player token for multiplayer auth */
function playerHeaders() {
  const token = getPlayerToken();
  return token ? { 'X-Player-Token': token } : {};
}

// ── API calls ────────────────────────────────────────────────────────────────

/** POST /api/multiplayer/rooms */
export const createRoom = (params: CreateRoomParams): Promise<CreateRoomResponse> =>
  client.post(BASE, params).then((r) => r.data?.data ?? r.data);

/** POST /api/multiplayer/rooms/{code}/join */
export const joinRoom = (code: string, params: JoinRoomParams): Promise<JoinRoomResponse> =>
  client.post(`${BASE}/${code}/join`, params).then((r) => r.data?.data ?? r.data);

/** Helper: unwrap response to get the room object.
 *  API returns { room: { ... }, current_round?: {...}, track_options?: [...] }
 *  or { data: { room: { ... }, ... } }.
 *  We merge sibling `current_round` → `current_round_data` and `track_options` into the room. */
function unwrapRoom(r: { data: unknown }): GameRoom {
  const d = r.data as Record<string, unknown>;
  let room: GameRoom;
  let container: Record<string, unknown> = d;

  // { data: { room: ... } }
  if (d?.data && typeof d.data === 'object') {
    const inner = d.data as Record<string, unknown>;
    container = inner;
    if (inner.room && typeof inner.room === 'object') {
      room = inner.room as GameRoom;
    } else {
      room = inner as unknown as GameRoom;
    }
  }
  // { room: ... }
  else if (d?.room && typeof d.room === 'object') {
    room = d.room as GameRoom;
  } else {
    room = d as unknown as GameRoom;
  }

  // Merge sibling current_round → current_round_data
  if (container.current_round && typeof container.current_round === 'object') {
    room.current_round_data = container.current_round as GameRoom['current_round_data'];
  }

  // Merge sibling track_options
  if (Array.isArray(container.track_options)) {
    room.track_options = container.track_options as GameRoom['track_options'];
  }

  return room;
}

/** GET /api/multiplayer/rooms/{id} */
export const getRoom = (id: number): Promise<GameRoom> =>
  client.get(`${BASE}/${id}`, { headers: playerHeaders() }).then(unwrapRoom);

/** POST /api/multiplayer/rooms/{id}/start */
export const startRoom = (id: number): Promise<GameRoom> =>
  client.post(`${BASE}/${id}/start`, {}, { headers: playerHeaders() }).then(unwrapRoom);

/** POST /api/multiplayer/rooms/{id}/answer */
export const submitRoomAnswer = (id: number, params: SubmitAnswerParams): Promise<MultiplayerAnswerResult> =>
  client.post(`${BASE}/${id}/answer`, params, { headers: playerHeaders() }).then((r) => r.data?.data ?? r.data);

/** POST /api/multiplayer/rooms/{id}/timeout */
export const timeoutRoom = (id: number): Promise<MultiplayerAnswerResult> =>
  client.post(`${BASE}/${id}/timeout`, {}, { headers: playerHeaders() }).then((r) => r.data?.data ?? r.data);


/** POST /api/multiplayer/rooms/{id}/leave */
export const leaveRoom = (id: number): Promise<void> =>
  client.post(`${BASE}/${id}/leave`, {}, { headers: playerHeaders() });

/** GET /api/multiplayer/rooms/{id}/leaderboard */
export const getRoomLeaderboard = (id: number): Promise<GamePlayer[]> =>
  client.get(`${BASE}/${id}/leaderboard`, { headers: playerHeaders() }).then((r) => r.data?.leaderboard ?? r.data?.data ?? r.data);

