import { useParams, Link } from 'react-router-dom';
import { useGameState } from '../../hooks/queries/useGame';
import { LoadingBlock, ErrorBlock } from '../../components/ui/Feedback';
import AppLayout from '../../components/ui/AppLayout';

export default function GameResultsPage() {
  const { id } = useParams<{ id: string }>();
  const gameId = Number(id);
  const { data: game, isLoading, isError, error, refetch } = useGameState(gameId || undefined);

  if (isLoading) {
    return (
      <AppLayout>
        <LoadingBlock text="Loading results…" />
      </AppLayout>
    );
  }

  if (isError || !game) {
    return (
      <AppLayout>
        <ErrorBlock message={(error as Error)?.message || 'Game not found'} onRetry={() => refetch()} />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="mb-3 text-5xl">🏆</div>
        <h1 className="mb-1 text-3xl font-black text-white">Game Over!</h1>
        {game.artist && (
          <p className="text-sm text-zinc-500">{game.artist.name} · {game.difficulty}</p>
        )}
      </div>

      {/* Score card */}
      <div className="mb-8 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-8 text-center">
        <div className="mb-1 text-5xl font-black text-violet-400">{game.score}</div>
        <div className="text-sm text-zinc-500">total points</div>
        <div className="mt-4 flex justify-center gap-6 text-sm">
          <div>
            <span className="font-bold text-emerald-400">{game.correct_answers_count}</span>
            <span className="mx-1 text-zinc-600">/</span>
            <span className="font-bold text-zinc-300">{game.total_rounds}</span>
            <span className="ml-1 text-zinc-600">correct</span>
          </div>
        </div>
      </div>

      {/* Play again */}
      <Link
        to="/game"
        className="block w-full rounded-xl bg-violet-600 px-6 py-4 text-center text-base font-bold text-white transition hover:bg-violet-500"
      >
        Play Again →
      </Link>
    </AppLayout>
  );
}

