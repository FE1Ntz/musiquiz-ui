import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useArtistList, useCreateGame } from '../../hooks/queries/useGame';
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

export default function GameSetupPage() {
  const navigate = useNavigate();
  const { data: artists, isLoading, isError, error, refetch } = useArtistList();
  const createGame = useCreateGame();

  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [answerMode, setAnswerMode] = useState<AnswerMode>('multiple_choice');
  const [filter, setFilter] = useState('');

  const filtered = (artists ?? []).filter((a) =>
    a.name.toLowerCase().includes(filter.toLowerCase()),
  );

  const handleStart = async () => {
    if (!selectedArtist) return;
    try {
      const result = await createGame.mutateAsync({
        artist_id: selectedArtist.id,
        difficulty,
        answer_mode: answerMode,
      });
      navigate(`/game/${result.game_session.id}`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (err instanceof Error ? err.message : 'Failed to create game');
      toast.error(msg);
    }
  };

  return (
    <AppLayout>
      <h1 className="mb-2 text-3xl font-black text-white">🎵 Music Quiz</h1>
      <p className="mb-8 text-sm text-zinc-500">Pick an artist and test your knowledge!</p>

      {/* Difficulty */}
      <div className="mb-8">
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
      <div className="mb-8">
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
        <EmptyBlock text="No artists available. Ask an admin to import some!" />
      )}

      {filtered.length > 0 && (
        <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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

      {/* Start button */}
      <button
        onClick={handleStart}
        disabled={!selectedArtist || createGame.isPending}
        className="w-full rounded-xl bg-violet-600 px-6 py-4 text-base font-bold text-white transition hover:bg-violet-500 disabled:opacity-30"
      >
        {createGame.isPending
          ? 'Starting…'
          : selectedArtist
            ? `Start Quiz — ${selectedArtist.name}`
            : 'Select an artist to start'}
      </button>
    </AppLayout>
  );
}


