import { useParams, Link, useLocation } from 'react-router-dom';
import { useRoom, useRoomLeaderboard } from '../../hooks/queries/useMultiplayer';
import { clearPlayerToken } from '../../api/multiplayer';
import { LoadingBlock, ErrorBlock } from '../../components/ui/Feedback';
import AppLayout from '../../components/ui/AppLayout';

export default function MultiplayerResultsPage() {
  const { id } = useParams<{ id: string }>();
  const roomId = Number(id);
  const location = useLocation();

  // Try to get leaderboard from navigation state (passed by WebSocket GameFinished event)
  const wsLeaderboard = (location.state as { leaderboard?: { player_id: number; nickname: string; score: number; correct_answers_count: number }[] })?.leaderboard;

  const { data: room, isLoading: roomLoading, isError: roomError, error, refetch } = useRoom(roomId || undefined);
  // Only fetch leaderboard from API if we don't have it from WebSocket
  const { data: apiLeaderboard, isLoading: lbLoading } = useRoomLeaderboard(!wsLeaderboard ? (roomId || undefined) : undefined);

  const isLoading = roomLoading || (!wsLeaderboard && lbLoading);

  if (isLoading) {
    return <AppLayout><LoadingBlock text="Loading results…" /></AppLayout>;
  }

  if (roomError || !room) {
    return <AppLayout><ErrorBlock message={(error as Error)?.message || 'Room not found'} onRetry={() => refetch()} /></AppLayout>;
  }

  // Build players list: prefer WS leaderboard, then API leaderboard, then room.players
  const players = wsLeaderboard
    ? wsLeaderboard.map((entry) => ({
        id: entry.player_id,
        nickname: entry.nickname,
        score: entry.score,
        correct_answers_count: entry.correct_answers_count,
        is_host: (room.players ?? []).find((p) => p.id === entry.player_id)?.is_host ?? false,
        is_connected: true,
      }))
    : apiLeaderboard ?? [...(room.players ?? [])].sort((a, b) => b.score - a.score);

  const medals = ['🥇', '🥈', '🥉'];

  return (
    <AppLayout>
      <div className="mb-8 text-center">
        <div className="mb-3 text-5xl">🏆</div>
        <h1 className="mb-1 text-3xl font-black text-white">Game Over!</h1>
        {room.artist && (
          <p className="text-sm text-zinc-500">
            {room.artist.name} · {room.difficulty} · Room {room.code}
          </p>
        )}
      </div>

      {/* Leaderboard */}
      <div className="mb-8">
        <h2 className="mb-4 text-center text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Leaderboard
        </h2>
        <div className="space-y-2">
          {players.map((player, index) => (
            <div
              key={player.id ?? `player-${index}`}
              className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                index === 0
                  ? 'border-amber-500/30 bg-amber-500/[0.07]'
                  : index === 1
                    ? 'border-zinc-400/20 bg-zinc-400/[0.04]'
                    : index === 2
                      ? 'border-orange-600/20 bg-orange-600/[0.04]'
                      : 'border-white/[0.06] bg-white/[0.02]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="w-8 text-center text-lg">
                  {index < 3 ? medals[index] : `#${index + 1}`}
                </span>
                <div>
                  <span className="text-sm font-bold text-zinc-100">{player.nickname}</span>
                  {player.is_host && (
                    <span className="ml-2 text-[10px] text-zinc-500">Host</span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-violet-400">{player.score}</div>
                <div className="text-[10px] text-zinc-600">
                  {player.correct_answers_count}/{room.total_rounds} correct
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Link
          to={`/multiplayer/${roomId}`}
          className="flex-1 rounded-xl bg-violet-600 px-6 py-4 text-center text-base font-bold text-white transition hover:bg-violet-500"
        >
          🔄 Back to Room
        </Link>
        <Link
          to="/multiplayer"
          onClick={() => clearPlayerToken()}
          className="rounded-xl border border-white/6 bg-white/2 px-6 py-4 text-center text-base font-bold text-zinc-400 transition hover:border-white/10 hover:text-white"
        >
          🚪 Leave
        </Link>
      </div>
    </AppLayout>
  );
}
