import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useArtistList } from '../../hooks/queries/useGame';
import { useCreateRoom, useJoinRoom } from '../../hooks/queries/useMultiplayer';
import { setPlayerSession, clearPlayerToken } from '../../api/multiplayer';
import { LoadingBlock, ErrorBlock, EmptyBlock } from '../../components/ui/Feedback';
import AppLayout from '../../components/ui/AppLayout';
import toast from 'react-hot-toast';
import type { Difficulty, AnswerMode, Artist } from '../../types/api';

const DIFFICULTIES: { value: Difficulty; label: string; desc: string }[] = [
  { value: 'easy', label: 'Easy', desc: '30 s snippet' },
  { value: 'medium', label: 'Medium', desc: '15 s snippet' },
  { value: 'hard', label: 'Hard', desc: '5 s snippet' },
];

const ANSWER_MODES: { value: AnswerMode; label: string; icon: string; desc: string }[] = [
  { value: 'multiple_choice', label: 'Multiple Choice', icon: '🔘', desc: 'Pick from options' },
  { value: 'text_input', label: 'Text Input', icon: '⌨️', desc: 'Type the answer' },
];

type Tab = 'create' | 'join';

export default function MultiplayerLobbyPage() {
  const navigate = useNavigate();
  const { data: artists, isLoading, isError, error, refetch } = useArtistList();
  const createRoom = useCreateRoom();
  const joinRoom = useJoinRoom();

  const [tab, setTab] = useState<Tab>('create');
  const [nickname, setNickname] = useState('');

  // Create room state
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [answerMode, setAnswerMode] = useState<AnswerMode>('multiple_choice');
  const [filter, setFilter] = useState('');

  // Join room state
  const [roomCode, setRoomCode] = useState('');

  const filtered = (artists ?? []).filter((a) =>
    a.name.toLowerCase().includes(filter.toLowerCase()),
  );

  const handleCreate = async () => {
    if (!selectedArtist || !nickname.trim()) return;
    clearPlayerToken(); // clear any stale session
    try {
      const result = await createRoom.mutateAsync({
        artist_id: selectedArtist.id,
        difficulty,
        answer_mode: answerMode,
        nickname: nickname.trim(),
      });
      setPlayerSession(result.player_token, result.player.id);
      navigate(`/multiplayer/${result.room.id}`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (err instanceof Error ? err.message : 'Failed to create room');
      toast.error(msg);
    }
  };

  const handleJoin = async () => {
    if (!roomCode.trim() || !nickname.trim()) return;
    clearPlayerToken(); // clear any stale session
    try {
      const result = await joinRoom.mutateAsync({
        code: roomCode.trim().toUpperCase(),
        nickname: nickname.trim(),
      });
      setPlayerSession(result.player_token, result.player.id);
      navigate(`/multiplayer/${result.room.id}`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (err instanceof Error ? err.message : 'Failed to join room');
      toast.error(msg);
    }
  };

  return (
    <AppLayout>
      <h1 className="mb-2 text-3xl font-black text-white">👥 Multiplayer</h1>
      <p className="mb-6 text-sm text-zinc-500">Create a room or join one with a code</p>

      {/* Nickname */}
      <div className="mb-6">
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Your Nickname
        </label>
        <input
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="Enter your nickname…"
          maxLength={20}
          className="w-full rounded-xl border border-white/[0.06] bg-white/[0.04] px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-violet-500/40"
        />
      </div>

      {/* Tab switcher */}
      <div className="mb-6 flex gap-2 rounded-xl bg-white/[0.03] p-1">
        {(['create', 'join'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-bold transition ${
              tab === t
                ? 'bg-violet-600/20 text-violet-300'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {t === 'create' ? '🎮 Create Room' : '🔗 Join Room'}
          </button>
        ))}
      </div>

      {tab === 'join' ? (
        /* ── Join Room ── */
        <div>
          <div className="mb-6 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Room Code
            </label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="Enter 6-digit code…"
              maxLength={6}
              className="w-full rounded-xl border border-white/[0.06] bg-white/[0.04] px-4 py-4 text-center text-2xl font-black tracking-[0.3em] text-white outline-none placeholder:text-zinc-600 placeholder:text-base placeholder:tracking-normal focus:border-violet-500/40"
              autoFocus
            />
          </div>
          <button
            onClick={handleJoin}
            disabled={!roomCode.trim() || !nickname.trim() || joinRoom.isPending}
            className="w-full rounded-xl bg-violet-600 px-6 py-4 text-base font-bold text-white transition hover:bg-violet-500 disabled:opacity-30"
          >
            {joinRoom.isPending ? 'Joining…' : 'Join Room'}
          </button>
        </div>
      ) : (
        /* ── Create Room ── */
        <div>
          {/* Difficulty */}
          <div className="mb-6">
            <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Difficulty
            </label>
            <div className="flex gap-3">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.value}
                  onClick={() => setDifficulty(d.value)}
                  className={`flex-1 rounded-xl border px-4 py-3 text-center transition ${
                    difficulty === d.value
                      ? 'border-violet-500/50 bg-violet-600/15 text-violet-300'
                      : 'border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:border-white/10'
                  }`}
                >
                  <div className="text-sm font-bold">{d.label}</div>
                  <div className="mt-0.5 text-[11px] opacity-60">{d.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Answer Mode */}
          <div className="mb-6">
            <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Answer Mode
            </label>
            <div className="flex gap-3">
              {ANSWER_MODES.map((m) => (
                <button
                  key={m.value}
                  onClick={() => setAnswerMode(m.value)}
                  className={`flex-1 rounded-xl border px-4 py-3 text-center transition ${
                    answerMode === m.value
                      ? 'border-violet-500/50 bg-violet-600/15 text-violet-300'
                      : 'border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:border-white/10'
                  }`}
                >
                  <div className="text-lg">{m.icon}</div>
                  <div className="text-sm font-bold">{m.label}</div>
                  <div className="mt-0.5 text-[11px] opacity-60">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Artist filter */}
          <div className="mb-4">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Choose an Artist
            </label>
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter artists…"
              className="w-full rounded-xl border border-white/[0.06] bg-white/[0.04] px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-violet-500/40"
            />
          </div>

          {/* Artist list */}
          {isLoading && <LoadingBlock text="Loading artists…" />}
          {isError && <ErrorBlock message={(error as Error)?.message} onRetry={() => refetch()} />}
          {!isLoading && !isError && filtered.length === 0 && (
            <EmptyBlock text="No artists available." />
          )}

          {filtered.length > 0 && (
            <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((artist) => (
                <button
                  key={artist.id}
                  onClick={() => setSelectedArtist(artist)}
                  className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${
                    selectedArtist?.id === artist.id
                      ? 'border-violet-500/50 bg-violet-600/15'
                      : 'border-white/[0.06] bg-white/[0.02] hover:border-white/10'
                  }`}
                >
                  {artist.cover ? (
                    <img src={artist.cover} alt={artist.name} className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-violet-600/10 text-xl">
                      🎤
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-zinc-100">{artist.name}</div>
                    {artist.albums_count != null && (
                      <div className="text-[11px] text-zinc-600">{artist.albums_count} albums</div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Create button */}
          <button
            onClick={handleCreate}
            disabled={!selectedArtist || !nickname.trim() || createRoom.isPending}
            className="w-full rounded-xl bg-violet-600 px-6 py-4 text-base font-bold text-white transition hover:bg-violet-500 disabled:opacity-30"
          >
            {createRoom.isPending
              ? 'Creating…'
              : selectedArtist
                ? `Create Room — ${selectedArtist.name}`
                : 'Select an artist to create room'}
          </button>
        </div>
      )}
    </AppLayout>
  );
}

