import { useQuery, useMutation } from '@tanstack/react-query';
import {
  createRoom,
  joinRoom,
  getRoom,
  startRoom,
  submitRoomAnswer,
  timeoutRoom,
  leaveRoom,
  getRoomLeaderboard,
} from '../../api/multiplayer';
import type {
  CreateRoomParams,
  JoinRoomParams,
  SubmitAnswerParams,
} from '../../types/api';

/** Fetch room state once (for initial load / reconnect). No polling. */
export function useRoom(id: number | undefined) {
  return useQuery({
    queryKey: ['room', id],
    queryFn: () => getRoom(id!),
    enabled: !!id,
    staleTime: 0, // always refetch on mount — room state changes frequently
    refetchOnWindowFocus: true,
  });
}

export function useRoomLeaderboard(id: number | undefined) {
  return useQuery({
    queryKey: ['room', id, 'leaderboard'],
    queryFn: () => getRoomLeaderboard(id!),
    enabled: !!id,
  });
}

export function useCreateRoom() {
  return useMutation({
    mutationFn: (params: CreateRoomParams) => createRoom(params),
  });
}

export function useJoinRoom() {
  return useMutation({
    mutationFn: ({ code, ...params }: JoinRoomParams & { code: string }) =>
      joinRoom(code, params),
  });
}

export function useStartRoom(id: number) {
  return useMutation({
    mutationFn: () => startRoom(id),
  });
}

export function useSubmitRoomAnswer(id: number) {
  return useMutation({
    mutationFn: (params: SubmitAnswerParams) => submitRoomAnswer(id, params),
  });
}

export function useRoomTimeout(id: number) {
  return useMutation({
    mutationFn: () => timeoutRoom(id),
  });
}

export function useLeaveRoom(id: number) {
  return useMutation({
    mutationFn: () => leaveRoom(id),
  });
}
