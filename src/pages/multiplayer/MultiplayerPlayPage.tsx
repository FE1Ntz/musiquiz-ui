import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRoom, useSubmitRoomAnswer, useRoomTimeout } from '../../hooks/queries/useMultiplayer';
import { useRoomChannel } from '../../hooks/useRoomChannel';
import { LoadingBlock, ErrorBlock } from '../../components/ui/Feedback';
import AppLayout from '../../components/ui/AppLayout';
import toast from 'react-hot-toast';
import type { RoundStartedEvent, RoundResultsEvent } from '../../types/api';

// ── Types for local round state ──────────────────────────────────────────────
interface RoundData {
  round_number: number;
  total_rounds: number;
  preview_url: string;
  snippet_start_second: number;
  snippet_end_second: number;
  track_options: { id: number; title: string }[] | null;
  started_at: string;
}

export default function MultiplayerPlayPage() {
  const { id } = useParams<{ id: string }>();
  const roomId = Number(id);
  const navigate = useNavigate();

  // Initial room load (one-shot, no polling)
  const { data: room, isLoading, isError, error, refetch } = useRoom(roomId || undefined);
  const submitAnswerMut = useSubmitRoomAnswer(roomId);
  const timeoutMut = useRoomTimeout(roomId);

  // ── Round state (driven by WebSocket events) ───────────────────────────
  const [currentRound, setCurrentRound] = useState<RoundData | null>(null);
  const [guess, setGuess] = useState('');
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [lastResult, setLastResult] = useState<{ correct: boolean; points_awarded: number } | null>(null);
  const [audioError, setAudioError] = useState(false);
  const [timeLeft, setTimeLeft] = useState(1);

  // Round results overlay (between rounds)
  const [roundResults, setRoundResults] = useState<RoundResultsEvent | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const timerRef = useRef<number | null>(null);
  const autoSubmittedRef = useRef(false);
  const lastRoundRef = useRef<number | null>(null);

  const timeLimit = room?.difficulty === 'hard' ? 10 : room?.difficulty === 'medium' ? 15 : 30;
  const deadlineRef = useRef<number>(0);
  /** True only after the reset-state effect has computed a valid deadline for the current round */
  const roundReadyRef = useRef(false);
  const isMultipleChoice = room?.answer_mode === 'multiple_choice';

  // ── Seed round from server data on load / reconnect ─────────────────
  const seededRoundRef = useRef<number | null>(null);

  // Retry fetching room data if game is in progress but no round data yet
  useEffect(() => {
    if (!room || currentRound) return;
    if (room.status !== 'in_progress' && room.status !== 'between_rounds') return;
    if (room.current_round_data) return; // seed effect below will handle it
    const timer = setTimeout(() => refetch(), 1500);
    return () => clearTimeout(timer);
  }, [room, currentRound, refetch]);

  useEffect(() => {
    if (!room?.current_round_data) return;
    const rd = room.current_round_data;
    // Only seed if we haven't seeded this round yet
    if (seededRoundRef.current === rd.round_number) return;
    seededRoundRef.current = rd.round_number;
    setCurrentRound({
      round_number: rd.round_number,
      total_rounds: room.total_rounds,
      preview_url: rd.preview_url,
      snippet_start_second: rd.snippet_start_second,
      snippet_end_second: rd.snippet_end_second,
      track_options: room.track_options ?? null,
      started_at: rd.started_at ?? new Date().toISOString(),
    });
    // If round is already completed on server (reconnect scenario),
    // mark as answered so we don't try to submit/timeout
    if (rd.is_completed) {
      setAnswered(true);
      setLastResult({ correct: false, points_awarded: 0 });
    }
  }, [room]);

  // ── WebSocket channel ──────────────────────────────────────────────────
  useRoomChannel(room?.code, {
    onRoundStarted(e: RoundStartedEvent) {
      roundReadyRef.current = false; // prevent stale timer from firing
      setRoundResults(null); // clear previous round results
      seededRoundRef.current = e.round_number; // prevent seed effect from overwriting
      setCurrentRound({
        round_number: e.round_number,
        total_rounds: e.total_rounds,
        preview_url: e.preview_url,
        snippet_start_second: e.snippet_start_second,
        snippet_end_second: e.snippet_end_second,
        track_options: e.track_options,
        started_at: e.started_at,
      });
    },
    onRoundResults(e: RoundResultsEvent) {
      setRoundResults(e);
      // If user hasn't answered yet (server timed out), mark as answered
      setAnswered((prev) => {
        if (!prev) {
          setLastResult({ correct: false, points_awarded: 0 });
        }
        return true;
      });
    },
    onGameFinished(e) {
      navigate(`/multiplayer/${roomId}/results`, {
        replace: true,
        state: { leaderboard: e.leaderboard },
      });
    },
  });

  // ── Reset state when round changes ─────────────────────────────────────
  useEffect(() => {
    if (!currentRound?.started_at) return;
    if (lastRoundRef.current === currentRound.round_number) return;
    lastRoundRef.current = currentRound.round_number;

    const serverStart = new Date(currentRound.started_at).getTime();
    const now = Date.now();
    const elapsed = now - serverStart;
    const remaining = Math.max(0, timeLimit * 1000 - elapsed);

    // Mark round as NOT ready until we finish setting up
    roundReadyRef.current = false;

    deadlineRef.current = now + remaining;

    setGuess('');
    setSelectedOptionId(null);
    setAnswered(false);
    setLastResult(null);
    setAudioError(false);
    autoSubmittedRef.current = false;
    setTimeLeft(remaining / (timeLimit * 1000));

    // Only mark the round as ready if there's actual time left to play.
    // If the round has already expired (e.g. slow page load), let the
    // server's ProcessRoundTimeout job handle it instead of the client
    // immediately firing a timeout request.
    if (remaining > 2000) {
      roundReadyRef.current = true;
    }
  }, [currentRound?.round_number, currentRound?.started_at, timeLimit]);

  // ── Audio playback — synced with server round start time ───────────────
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentRound) return;

    const startSec = currentRound.snippet_start_second;
    const endSec = currentRound.snippet_end_second;

    const serverStart = new Date(currentRound.started_at).getTime();
    const elapsedSec = (Date.now() - serverStart) / 1000;
    const syncedStart = Math.min(startSec + elapsedSec, endSec);

    const handleLoaded = () => {
      audio.currentTime = syncedStart;
      if (syncedStart < endSec) audio.play().catch(() => {});
    };
    const handleTimeUpdate = () => {
      if (audio.currentTime >= endSec) audio.pause();
    };
    const handleError = () => {
      setAudioError(true);
      audio.removeAttribute('src');
    };

    audio.addEventListener('loadeddata', handleLoaded);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('error', handleError);

    if (audio.readyState >= 2) {
      audio.currentTime = syncedStart;
      if (syncedStart < endSec) audio.play().catch(() => {});
    }

    return () => {
      audio.removeEventListener('loadeddata', handleLoaded);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('error', handleError);
    };
  }, [currentRound]);

  // ── Redirect if room is already finished on load ───────────────────────
  // Only redirect if there's no active round (avoids stale cache redirect
  // when restarting a finished game via "Play Again")
  useEffect(() => {
    if (room?.status === 'finished' && !currentRound && !room.current_round_data) {
      navigate(`/multiplayer/${roomId}/results`, { replace: true });
    }
  }, [room?.status, room?.current_round_data, currentRound, roomId, navigate]);

  // ── Submit answer ──────────────────────────────────────────────────────
  const handleSubmitAnswer = useCallback(async (optionId?: number) => {
    if (answered || !currentRound) return;

    const serverStart = new Date(currentRound.started_at).getTime();
    const answerTimeMs = Date.now() - serverStart;

    const params: { guessed_track_id?: number; text_guess?: string; answer_time_ms: number } = {
      answer_time_ms: answerTimeMs,
    };

    if (optionId != null) {
      params.guessed_track_id = optionId;
    } else if (guess.trim()) {
      params.text_guess = guess.trim();
    }

    try {
      const result = await submitAnswerMut.mutateAsync(params);
      setAnswered(true);
      setLastResult({ correct: result.correct, points_awarded: result.points_awarded });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to submit answer';
      toast.error(msg);
      setAnswered(true);
      setLastResult({ correct: false, points_awarded: 0 });
    }
  }, [answered, currentRound, guess, submitAnswerMut]);

  // ── Handle timeout ─────────────────────────────────────────────────────
  const handleTimeout = useCallback(async () => {
    if (answered || !currentRound || !roundReadyRef.current) return;
    try {
      const result = await timeoutMut.mutateAsync();
      setAnswered(true);
      setLastResult({ correct: result.correct, points_awarded: result.points_awarded });
    } catch {
      // Don't show "Wrong" on API errors — the server will handle the
      // timeout via ProcessRoundTimeout and send RoundResults via WS.
    }
  }, [answered, currentRound, timeoutMut]);

  const timeoutRef = useRef(handleTimeout);
  useEffect(() => { timeoutRef.current = handleTimeout; }, [handleTimeout]);

  // ── Timer countdown ────────────────────────────────────────────────────
  useEffect(() => {
    // Don't start the timer until we have a valid round with a computed deadline
    if (answered || currentRound?.round_number == null || !roundReadyRef.current) {
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
      return;
    }

    const tick = () => {
      const now = Date.now();
      const remaining = Math.max(0, deadlineRef.current - now);
      const fraction = remaining / (timeLimit * 1000);
      setTimeLeft(fraction);

      if (remaining <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        timeoutRef.current();
        return;
      }

      timerRef.current = requestAnimationFrame(tick);
    };

    timerRef.current = requestAnimationFrame(tick);
    return () => {
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered, timeLimit, currentRound?.round_number]);

  // ── Handlers ───────────────────────────────────────────────────────────
  const handleOptionClick = (optionId: number) => {
    if (answered) return;
    setSelectedOptionId(optionId);
    handleSubmitAnswer(optionId);
  };

  // ── Loading / Error ────────────────────────────────────────────────────
  if (isLoading) {
    return <AppLayout><LoadingBlock text="Loading game…" /></AppLayout>;
  }

  if (isError || !room) {
    return <AppLayout><ErrorBlock message={(error as Error)?.message || 'Room not found'} onRetry={() => refetch()} /></AppLayout>;
  }

  const previewUrl = currentRound?.preview_url;
  const secondsLeft = Math.ceil(timeLeft * timeLimit);
  const barColor = timeLeft > 0.5 ? 'bg-emerald-500' : timeLeft > 0.2 ? 'bg-amber-400' : 'bg-red-500';
  const roundNumber = currentRound?.round_number ?? room.current_round;
  const totalRounds = currentRound?.total_rounds ?? room.total_rounds;
  const trackOptions = currentRound?.track_options ?? room.track_options ?? [];

  // Sort players by score for mini-leaderboard (use roundResults to update scores)
  const playersWithScores = (room.players ?? []).map((p) => {
    const result = roundResults?.player_results.find((r) => r.player_id === p.id);
    return result ? { ...p, score: result.total_score } : p;
  });
  const sortedPlayers = [...playersWithScores].sort((a, b) => b.score - a.score);

  return (
    <AppLayout>
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-white">
            {room.artist?.name ?? 'Music Quiz'}
          </h1>
          <p className="text-xs text-zinc-500">
            Round {roundNumber} / {totalRounds} · {room.difficulty} · Room {room.code}
          </p>
        </div>
      </div>

      {/* Mini live leaderboard */}
      <div className="mb-4 flex flex-wrap gap-2">
        {sortedPlayers.map((p, i) => (
          <div
            key={p.id}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs ${
              i === 0
                ? 'bg-amber-500/10 text-amber-300'
                : 'bg-white/3 text-zinc-400'
            }`}
          >
            <span className="font-bold">{p.nickname}</span>
            <span className="text-[10px] opacity-60">{p.score}pts</span>
          </div>
        ))}
      </div>

      {/* Round progress bar */}
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/6">
        <div
          className="h-full rounded-full bg-violet-600 transition-all duration-500"
          style={{ width: `${(roundNumber / totalRounds) * 100}%` }}
        />
      </div>

      {/* Countdown timer bar */}
      {!answered && currentRound && (
        <div className="mb-6">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">🎧 Listen & guess!</span>
            <span className={`text-xs font-bold tabular-nums ${timeLeft > 0.2 ? 'text-zinc-400' : 'text-red-400'}`}>
              {secondsLeft}s
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/6">
            <div
              className={`h-full rounded-full transition-none ${barColor}`}
              style={{ width: `${timeLeft * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Hidden audio */}
      {previewUrl && !audioError && (
        <audio
          ref={audioRef}
          src={previewUrl}
          key={`${roundNumber}-${previewUrl}`}
          preload="auto"
          className="hidden"
        />
      )}
      {audioError && !answered && (
        <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/[0.07] px-4 py-2 text-center">
          <p className="text-xs text-amber-300">⚠️ Audio preview unavailable — you can still guess</p>
        </div>
      )}

      {/* Answer area */}
      {!currentRound ? (
        /* ── Waiting for round data (first load / reconnect) ── */
        <div className="rounded-2xl border border-white/6 bg-white/2 p-8 text-center">
          <div className="mb-3 text-3xl animate-pulse">🎵</div>
          <p className="text-sm font-medium text-zinc-400 animate-pulse">
            Loading round…
          </p>
        </div>
      ) : !answered ? (
        isMultipleChoice ? (
          <div className="rounded-2xl border border-white/6 bg-white/2 p-5">
            <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Pick the correct track
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              {trackOptions.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => handleOptionClick(opt.id)}
                  disabled={submitAnswerMut.isPending}
                  className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                    selectedOptionId === opt.id
                      ? 'border-violet-500/50 bg-violet-600/20 text-violet-300'
                      : 'border-white/6 bg-white/4 text-zinc-200 hover:border-white/10 hover:bg-white/6'
                  } disabled:opacity-40`}
                >
                  {opt.title}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-white/6 bg-white/2 p-5">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Your guess
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                placeholder="Type the track name…"
                className="flex-1 rounded-xl border border-white/6 bg-white/4 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-violet-500/40"
                onKeyDown={(e) => e.key === 'Enter' && handleSubmitAnswer()}
                autoFocus
              />
              <button
                onClick={() => handleSubmitAnswer()}
                disabled={submitAnswerMut.isPending || !guess.trim()}
                className="shrink-0 rounded-xl bg-violet-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-violet-500 disabled:opacity-30"
              >
                {submitAnswerMut.isPending ? 'Checking…' : 'Submit'}
              </button>
            </div>
          </div>
        )
      ) : roundResults ? (
        /* ── Between-rounds: show correct answer + per-player results ── */
        <div className="rounded-2xl border border-white/6 bg-white/2 p-5">
          <div className="mb-4 text-center">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">Correct Answer</p>
            <p className="text-lg font-bold text-emerald-400">🎵 {roundResults.correct_track.title}</p>
          </div>
          <div className="space-y-1.5">
            {roundResults.player_results.map((r) => (
              <div key={r.player_id} className="flex items-center justify-between rounded-lg px-3 py-2 bg-white/[0.03]">
                <div className="flex items-center gap-2">
                  <span className="text-sm">{r.is_correct ? '✅' : '❌'}</span>
                  <span className="text-sm font-medium text-zinc-200">{r.nickname}</span>
                </div>
                <div className="text-right">
                  <span className={`text-sm font-bold ${r.points_awarded > 0 ? 'text-emerald-400' : r.points_awarded < 0 ? 'text-red-400' : 'text-zinc-500'}`}>
                    {r.points_awarded > 0 ? '+' : ''}{r.points_awarded}
                  </span>
                  <span className="ml-2 text-[10px] text-zinc-600">{r.total_score}pts</span>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-zinc-500 animate-pulse">
            Next round starting…
          </p>
        </div>
      ) : (
        /* ── Waiting for other players ── */
        <div
          className={`rounded-2xl border p-6 text-center ${
            lastResult?.correct
              ? 'border-emerald-500/30 bg-emerald-500/[0.07]'
              : 'border-red-500/30 bg-red-500/[0.07]'
          }`}
        >
          <div className="mb-2 text-3xl">{lastResult?.correct ? '✅' : '❌'}</div>
          <p className="mb-1 text-lg font-bold text-white">
            {lastResult?.correct ? 'Correct!' : 'Wrong!'}
          </p>
          {lastResult && (
            <p className="mb-4 text-sm text-zinc-400">
              {lastResult.correct
                ? `+${lastResult.points_awarded} points`
                : 'No points this round'}
            </p>
          )}
          <p className="text-xs text-zinc-500 animate-pulse">
            Waiting for other players…
          </p>
        </div>
      )}
    </AppLayout>
  );
}

