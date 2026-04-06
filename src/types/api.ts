// ── User & Auth ──────────────────────────────────────────────────────────────

export interface User {
  id: number;
  name: string;
  email: string;
  roles?: string[];
  permissions?: string[];
}

export interface AuthTokens {
  token: string;
  refresh_token: string;
  expires_in: number;
  user: User;
}

export interface LoginCredentials {
  email: string;
  password: string;
  device_name: string;
}

// ── Artist ───────────────────────────────────────────────────────────────────

export interface Artist {
  id: number;
  deezer_id: number;
  name: string;
  cover: string;
  albums_count?: number;
  fans?: number;
  created_at?: string;
  updated_at?: string;
  albums?: Album[];
  tracks?: Track[];
}

// ── Deezer Artist Search Result (from /admin/artists/search) ─────────────────

export interface DeezerArtistResult {
  id: number;
  name: string;
  picture?: string;
  picture_medium?: string;
  nb_album?: number;
  nb_fan?: number;
}

// ── Album ────────────────────────────────────────────────────────────────────

export interface Album {
  id: number;
  deezer_id: number;
  title: string;
  cover?: string;
  record_type?: string;
  release_date?: string;
  explicit_lyrics: boolean;
  created_at?: string;
  updated_at?: string;
  tracks?: Track[];
  artists?: Artist[];
}

// ── Track ────────────────────────────────────────────────────────────────────

export interface Track {
  id: number;
  deezer_id: number;
  title: string;
  duration: number;
  track_position?: number;
  explicit_lyrics: boolean;
  isrc?: string;
  preview?: string;
  album_id?: number;
  album?: Album;
  artists?: Artist[];
  created_at?: string;
  updated_at?: string;
}

// ── Game ─────────────────────────────────────────────────────────────────────

export type Difficulty = 'easy' | 'medium' | 'hard';
export type AnswerMode = 'multiple_choice' | 'text_input';
export type GameStatus = 'waiting' | 'in_progress' | 'finished' | 'abandoned';

// ── Multiplayer ──────────────────────────────────────────────────────────────

export type RoomStatus = 'waiting_for_players' | 'starting' | 'in_progress' | 'between_rounds' | 'finished';

export interface GamePlayer {
  id: number;
  nickname: string;
  score: number;
  correct_answers_count: number;
  is_host: boolean;
  is_connected: boolean;
}

export interface GameRoom {
  id: number;
  code: string;
  artist: Pick<Artist, 'id' | 'name' | 'cover'>;
  difficulty: Difficulty;
  answer_mode: AnswerMode;
  status: RoomStatus;
  max_players: number;
  current_round: number;
  total_rounds: number;
  players?: GamePlayer[];
  current_round_data?: CurrentRoundData;
  track_options?: { id: number; title: string }[];
  started_at?: string;
  finished_at?: string;
}

export interface CreateRoomParams {
  artist_id: number;
  difficulty?: Difficulty;
  answer_mode?: AnswerMode;
  total_rounds?: number;
  max_players?: number;
  nickname: string;
}

export interface JoinRoomParams {
  nickname: string;
}

export interface CreateRoomResponse {
  room: GameRoom;
  player: GamePlayer;
  player_token: string;
}

export interface JoinRoomResponse {
  room: GameRoom;
  player: GamePlayer;
  player_token: string;
}

export interface MultiplayerAnswerResult {
  correct: boolean;
  points_awarded: number;
  updated_total_score: number;
}

/** Returned by GET /api/games/{id} (show/state) */
export interface GameState {
  id: number;
  artist: Pick<Artist, 'id' | 'name' | 'cover'>;
  difficulty: Difficulty;
  answer_mode: AnswerMode;
  current_round: number;
  total_rounds: number;
  score: number;
  correct_answers_count: number;
  status: GameStatus;
  started_at?: string;
  ended_at?: string;
  current_round_data?: CurrentRoundData;
  track_options?: { id: number; title: string }[];
}

/** Round data nested inside GameState */
export interface CurrentRoundData {
  round_number: number;
  preview_url: string;
  snippet_start_second: number;
  snippet_end_second: number;
  is_completed?: boolean;
  started_at?: string;
}

/** GameSessionResource — returned by create/nextRound/finish */
export interface GameSessionResource {
  id: number;
  artist?: Artist;
  difficulty: Difficulty;
  answer_mode: AnswerMode;
  current_round: number;
  total_rounds: number;
  score: number;
  correct_answers_count: number;
  status: GameStatus;
  started_at?: string;
  ended_at?: string;
  created_at?: string;
}

/** Returned by POST /api/games/{id}/answer */
export interface AnswerResult {
  correct: boolean;
  points_awarded: number;
  score_delta: number;
  updated_total_score: number;
  round_finished: boolean;
}

export interface CreateGameParams {
  artist_id: number;
  difficulty?: Difficulty;
  answer_mode?: AnswerMode;
  total_rounds?: number;
}

export interface SubmitAnswerParams {
  guessed_track_id?: number;
  text_guess?: string;
  answer_time_ms: number;
}

// ── WebSocket Events (Laravel Reverb) ────────────────────────────────────────

export interface PlayerJoinedRoomEvent {
  room_code: string;
  player: Pick<GamePlayer, 'id' | 'nickname' | 'is_host'>;
  player_count: number;
  max_players: number;
}

export interface PlayerLeftRoomEvent {
  room_code: string;
  player: Pick<GamePlayer, 'id' | 'nickname'>;
  player_count: number;
}

export interface RoundStartedEvent {
  room_code: string;
  round_number: number;
  total_rounds: number;
  preview_url: string;
  snippet_start_second: number;
  snippet_end_second: number;
  difficulty: Difficulty;
  track_options: { id: number; title: string }[] | null;
  started_at: string;
}

export interface RoundPlayerResult {
  player_id: number;
  nickname: string;
  is_correct: boolean;
  points_awarded: number;
  answer_time_ms: number;
  total_score: number;
}

export interface RoundResultsEvent {
  room_code: string;
  round_number: number;
  correct_track: { id: number; title: string };
  player_results: RoundPlayerResult[];
}

export interface GameFinishedEvent {
  room_code: string;
  status: 'finished';
  leaderboard: {
    player_id: number;
    nickname: string;
    score: number;
    correct_answers_count: number;
  }[];
  finished_at: string;
}

// ── Paginated Response ───────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Get a display string for a track's artists */
export function trackArtistNames(track: Track): string {
  if (!track.artists || track.artists.length === 0) return 'Unknown Artist';
  return track.artists.map((a) => a.name).join(', ');
}
