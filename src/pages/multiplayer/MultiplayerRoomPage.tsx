import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useRoom, useStartRoom, useLeaveRoom } from '../../hooks/queries/useMultiplayer';
import { useRoomChannel } from '../../hooks/useRoomChannel';
import { clearPlayerToken, getPlayerId } from '../../api/multiplayer';
import { LoadingBlock, ErrorBlock } from '../../components/ui/Feedback';
import AppLayout from '../../components/ui/AppLayout';
import toast from 'react-hot-toast';
import type { GameRoom, GamePlayer } from '../../types/api';

export default function MultiplayerRoomPage() {
  const { id } = useParams<{ id: string }>();
  const roomId = Number(id);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: room, isLoading, isError, error, refetch } = useRoom(roomId || undefined);
  const startMut = useStartRoom(roomId);
  const leaveMut = useLeaveRoom(roomId);

  // ── WebSocket channel ──────────────────────────────────────────────────
  useRoomChannel(room?.code, {
    onPlayerJoined(e) {
      qc.setQueryData<GameRoom>(['room', roomId], (old) => {
        if (!old) return old;
        const exists = old.players?.some((p) => p.id === e.player.id);
        if (exists) return old;
        const newPlayer: GamePlayer = {
          ...e.player,
          score: 0,
          correct_answers_count: 0,
          is_connected: true,
        };
        return { ...old, players: [...(old.players ?? []), newPlayer] };
      });
    },
    onPlayerLeft(e) {
      qc.setQueryData<GameRoom>(['room', roomId], (old) => {
        if (!old) return old;
        return {
          ...old,
          players: (old.players ?? []).filter((p) => p.id !== e.player.id),
        };
      });
    },
    onRoundStarted() {
      // Update status in cache immediately so the play page doesn't see stale 'finished'
      qc.setQueryData<GameRoom>(['room', roomId], (old) =>
        old ? { ...old, status: 'in_progress' } : old,
      );
      qc.invalidateQueries({ queryKey: ['room', roomId] });
      navigate(`/multiplayer/${roomId}/play`, { replace: true });
    },
    onGameFinished(e) {
      navigate(`/multiplayer/${roomId}/results`, {
        replace: true,
        state: { leaderboard: e.leaderboard },
      });
    },
  });

  const handleStart = async () => {
    try {
      const updatedRoom = await startMut.mutateAsync();
      // Set fresh room data in cache so the play page sees 'in_progress', not stale 'finished'
      qc.setQueryData(['room', roomId], updatedRoom);
      // Navigate immediately — don't wait for WebSocket event
      navigate(`/multiplayer/${roomId}/play`, { replace: true });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to start game';
      toast.error(msg);
    }
  };

  const handleLeave = async () => {
    try {
      await leaveMut.mutateAsync();
    } catch { /* ignore */ }
    clearPlayerToken();
    navigate('/multiplayer');
  };

  // If the room is currently in progress, redirect to the play page (e.g. page refresh)
  useEffect(() => {
    if (!room) return;
    if (room.status === 'in_progress' || room.status === 'between_rounds') {
      navigate(`/multiplayer/${roomId}/play`, { replace: true });
    }
    // Don't redirect for 'finished' — user may have clicked "Back to Room"
  }, [room?.status, roomId, navigate]);

  if (isLoading) {
    return <AppLayout><LoadingBlock text="Loading room…" /></AppLayout>;
  }

  if (isError || !room) {
    return <AppLayout><ErrorBlock message={(error as Error)?.message || 'Room not found'} onRetry={() => refetch()} /></AppLayout>;
  }


  const players = room.players ?? [];
  const myId = getPlayerId();
  const isHost = myId != null && players.some((p) => p.id === myId && p.is_host);
  const isFinished = room.status === 'finished';

  return (
    <AppLayout>
      <div className="mb-8 text-center">
        <div className="mb-3 text-4xl">{isFinished ? '🏆' : '🏠'}</div>
        <h1 className="mb-2 text-2xl font-black text-white">
          {isFinished ? 'Game Finished' : 'Waiting Room'}
        </h1>
        <p className="text-sm text-zinc-500">
          {room.artist?.name} &middot; {room.difficulty} &middot; {room.answer_mode === 'multiple_choice' ? 'Multiple Choice' : 'Text Input'}
        </p>
      </div>

      <div className="mb-8 rounded-2xl border border-white/6 bg-white/2 p-6 text-center">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Room Code — Share with friends</p>
        <div className="text-4xl font-black tracking-[0.3em] text-violet-400">{room.code}</div>
        <button
          onClick={() => { navigator.clipboard.writeText(room.code); toast.success('Code copied!'); }}
          className="mt-3 rounded-lg bg-violet-600/10 px-4 py-1.5 text-xs font-semibold text-violet-300 transition hover:bg-violet-600/20"
        >
          📋 Copy Code
        </button>
      </div>

      <div className="mb-8">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Players ({players.length}/{room.max_players})
        </h2>
        <div className="space-y-2">
          {players.map((player) => (
            <div key={player.id} className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
              <div className="flex items-center gap-3">
                <div className={`h-2.5 w-2.5 rounded-full ${player.is_connected ? 'bg-emerald-500' : 'bg-zinc-600'}`} />
                <span className="text-sm font-bold text-zinc-100">{player.nickname}</span>
              </div>
              {player.is_host && (
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400">Host</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="mb-6 text-center">
        {isFinished ? (
          <p className="text-sm text-zinc-500">
            {isHost ? 'Start a new game when ready!' : 'Waiting for host to start a new game…'}
          </p>
        ) : (
          <p className="animate-pulse text-sm text-zinc-500">Waiting for players to join…</p>
        )}
      </div>

      <div className="flex gap-3">
        <button onClick={handleLeave} className="rounded-xl border border-white/6 bg-white/2 px-6 py-3 text-sm font-bold text-zinc-400 transition hover:border-white/10 hover:text-white">
          Leave
        </button>
        {isHost && (
          <button onClick={handleStart} disabled={players.length < 2 || startMut.isPending} className="flex-1 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-violet-500 disabled:opacity-30">
            {startMut.isPending ? 'Starting…' : isFinished ? `Play Again (${players.length} players)` : `Start Game (${players.length} players)`}
          </button>
        )}
      </div>
    </AppLayout>
  );
}
