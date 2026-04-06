import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getArtists, getArtist } from '../../api/artists';
import { createGame, getGameState, nextRound, submitAnswer, finishGame } from '../../api/game';
import type { CreateGameParams, SubmitAnswerParams } from '../../types/api';

// ── Artists (public) ─────────────────────────────────────────────────────────

export function useArtistList() {
  return useQuery({
    queryKey: ['artists'],
    queryFn: getArtists,
  });
}

export function useArtistDetail(id: number | undefined) {
  return useQuery({
    queryKey: ['artists', id],
    queryFn: () => getArtist(id!),
    enabled: !!id,
  });
}

// ── Game session ─────────────────────────────────────────────────────────────

export function useGameState(id: number | undefined) {
  return useQuery({
    queryKey: ['game', id],
    queryFn: () => getGameState(id!),
    enabled: !!id,
    refetchOnWindowFocus: false,
  });
}

export function useCreateGame() {
  return useMutation({
    mutationFn: (params: CreateGameParams) => createGame(params),
  });
}

export function useNextRound(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => nextRound(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['game', id] }),
  });
}

export function useSubmitAnswer(id: number) {
  return useMutation({
    mutationFn: (params: SubmitAnswerParams) => submitAnswer(id, params),
  });
}

export function useFinishGame(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => finishGame(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['game', id] }),
  });
}

