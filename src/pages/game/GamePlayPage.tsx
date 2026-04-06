import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGameState, useNextRound, useSubmitAnswer, useFinishGame } from '../../hooks/queries/useGame';
import { LoadingBlock, ErrorBlock } from '../../components/ui/Feedback';
import AppLayout from '../../components/ui/AppLayout';
import toast from 'react-hot-toast';

export default function GamePlayPage() {
  const { id } = useParams<{ id: string }>();
  const gameId = Number(id);
  const navigate = useNavigate();

  const { data: game, isLoading, isError, error, refetch } = useGameState(gameId || undefined);
  const nextRoundMut = useNextRound(gameId);
  const submitAnswerMut = useSubmitAnswer(gameId);
  const finishGameMut = useFinishGame(gameId);

  const [guess, setGuess] = useState('');
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [roundStartTime, setRoundStartTime] = useState<number>(Date.now());
  const [answered, setAnswered] = useState(false);
  const [lastResult, setLastResult] = useState<{ correct: boolean; points_awarded: number } | null>(null);
  const [audioError, setAudioError] = useState(false);
  const [timeLeft, setTimeLeft] = useState(1); // 0..1 fraction remaining

  const audioRef = useRef<HTMLAudioElement>(null);
  const timerRef = useRef<number | null>(null);
  const autoSubmittedRef = useRef(false);

  const currentRound = game?.current_round_data;
  const roundNumber = currentRound?.round_number;
  const timeLimit = game?.difficulty === 'hard' ? 10 : game?.difficulty === 'medium' ? 15 : 30;

  // ── Compute server-synced deadline once per round ──────────────────────
  const deadlineRef = useRef<number>(Date.now() + timeLimit * 1000);

  useEffect(() => {
    if (roundNumber == null || !currentRound?.started_at) return;

    // Server gives us the round start timestamp — compute deadline from it
    const serverStart = new Date(currentRound.started_at).getTime();
    const now = Date.now();
    // Clock offset: how far ahead/behind the client is vs server
    // We trust the server start and compute remaining time from it
    const elapsed = now - serverStart;
    const remaining = Math.max(0, timeLimit * 1000 - elapsed);
    deadlineRef.current = now + remaining;

    // Reset UI state
    setGuess('');
    setSelectedOptionId(null);
    setAnswered(false);
    setLastResult(null);
    setAudioError(false);
    setRoundStartTime(now);
    autoSubmittedRef.current = false;
    setTimeLeft(remaining / (timeLimit * 1000));
  }, [roundNumber, currentRound?.started_at, timeLimit]);

  // ── Audio: hidden playback ─────────────────────────────────────────────
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentRound) return;

    const startSec = currentRound.snippet_start_second;
    const endSec = currentRound.snippet_end_second;

    const handleLoaded = () => {
      audio.currentTime = startSec;
      audio.play().catch(() => {});
    };

    const handleTimeUpdate = () => {
      if (audio.currentTime >= endSec) {
        audio.pause();
      }
    };

    const handleError = () => {
      setAudioError(true);
      audio.removeAttribute('src');
    };

    audio.addEventListener('loadeddata', handleLoaded);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('error', handleError);

    if (audio.readyState >= 2) {
      audio.currentTime = startSec;
      audio.play().catch(() => {});
    }

    return () => {
      audio.removeEventListener('loadeddata', handleLoaded);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('error', handleError);
    };
  }, [currentRound]);

  // ── Redirect when finished ─────────────────────────────────────────────
  useEffect(() => {
    if (game?.status === 'finished') {
      navigate(`/game/${gameId}/results`, { replace: true });
    }
  }, [game?.status, gameId, navigate]);

  const isMultipleChoice = game?.answer_mode === 'multiple_choice';

  // ── Submit answer ──────────────────────────────────────────────────────
  const handleSubmitAnswer = useCallback(async (optionId?: number) => {
    if (answered || !currentRound) return;
    const answerTimeMs = Date.now() - roundStartTime;

    const params: { guessed_track_id?: number; text_guess?: string; answer_time_ms: number } = {
      answer_time_ms: answerTimeMs,
    };

    if (optionId != null) {
      params.guessed_track_id = optionId;
    } else if (guess.trim()) {
      params.text_guess = guess.trim();
    }
    // If neither set (timeout) — send just answer_time_ms (counts as wrong)

    try {
      const result = await submitAnswerMut.mutateAsync(params);
      setAnswered(true);
      setLastResult({ correct: result.correct, points_awarded: result.points_awarded });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to submit answer';
      toast.error(msg);
      // Still mark as answered so user can proceed
      setAnswered(true);
      setLastResult({ correct: false, points_awarded: 0 });
    }
  }, [answered, currentRound, guess, roundStartTime, submitAnswerMut]);

  // Keep handleSubmitAnswer in a ref so the timer effect can call it without stale closure
  const submitRef = useRef(handleSubmitAnswer);
  submitRef.current = handleSubmitAnswer;

  // Patch the timer auto-submit to use ref
  useEffect(() => {
    if (answered) {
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
        submitRef.current();
        return;
      }

      timerRef.current = requestAnimationFrame(tick);
    };

    timerRef.current = requestAnimationFrame(tick);
    return () => {
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
    };
  }, [answered, timeLimit, roundNumber]);

  // ── Auto-advance on correct answer ──────────────────────────────────
  const handleNextRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const autoAdvanceTimer = useRef<number | null>(null);

  useEffect(() => {
    // Auto-advance after any answer (correct or wrong) with a short delay
    if (!answered || !lastResult) return;

    const delay = lastResult.correct ? 1500 : 2000;
    autoAdvanceTimer.current = window.setTimeout(() => {
      handleNextRef.current();
    }, delay);

    return () => {
      if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
    };
  }, [answered, lastResult]);

  const handleOptionClick = (optionId: number) => {
    if (answered) return;
    setSelectedOptionId(optionId);
    handleSubmitAnswer(optionId);
  };

  const handleNext = async () => {
    if (!game) return;
    try {
      if (game.current_round >= game.total_rounds) {
        await finishGameMut.mutateAsync();
      } else {
        await nextRoundMut.mutateAsync();
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Failed to continue';
      toast.error(msg);
    }
  };

  // Keep ref in sync for auto-advance timer
  handleNextRef.current = handleNext;

  if (isLoading) {
    return (
      <AppLayout>
        <LoadingBlock text="Loading game…" />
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

  const previewUrl = currentRound?.preview_url;
  const secondsLeft = Math.ceil(timeLeft * timeLimit);

  // Bar color: green → yellow → red
  const barColor =
    timeLeft > 0.5 ? 'bg-emerald-500' : timeLeft > 0.2 ? 'bg-amber-400' : 'bg-red-500';

  return (
    <AppLayout>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-white">
            {game.artist?.name ?? 'Music Quiz'}
          </h1>
          <p className="text-xs text-zinc-500">
            Round {game.current_round} / {game.total_rounds} · {game.difficulty}
          </p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-black text-violet-400">{game.score}</div>
          <div className="text-[11px] text-zinc-600">points</div>
        </div>
      </div>

      {/* Round progress bar */}
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-violet-600 transition-all duration-500"
          style={{ width: `${(game.current_round / game.total_rounds) * 100}%` }}
        />
      </div>

      {/* ── Countdown timer bar ── */}
      {!answered && (
        <div className="mb-6">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">🎧 Listen & guess!</span>
            <span className={`text-xs font-bold tabular-nums ${timeLeft > 0.2 ? 'text-zinc-400' : 'text-red-400'}`}>
              {secondsLeft}s
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className={`h-full rounded-full transition-none ${barColor}`}
              style={{ width: `${timeLeft * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Hidden audio element */}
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
      {!answered ? (
        isMultipleChoice ? (
          /* ── Multiple Choice ── */
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
            <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Pick the correct track
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              {(game.track_options ?? []).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => handleOptionClick(opt.id)}
                  disabled={submitAnswerMut.isPending}
                  className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                    selectedOptionId === opt.id
                      ? 'border-violet-500/50 bg-violet-600/20 text-violet-300'
                      : 'border-white/[0.06] bg-white/[0.04] text-zinc-200 hover:border-white/10 hover:bg-white/[0.06]'
                  } disabled:opacity-40`}
                >
                  {opt.title}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* ── Text Input ── */
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Your guess
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                placeholder="Type the track name…"
                className="flex-1 rounded-xl border border-white/[0.06] bg-white/[0.04] px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-violet-500/40"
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
      ) : (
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
            {game.current_round >= game.total_rounds ? 'Loading results…' : 'Next round…'}
          </p>
        </div>
      )}
    </AppLayout>
  );
}




