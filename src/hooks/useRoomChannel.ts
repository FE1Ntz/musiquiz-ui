import { useEffect, useRef } from 'react';
import echo from '../echo';
import type {
  PlayerJoinedRoomEvent,
  PlayerLeftRoomEvent,
  RoundStartedEvent,
  RoundResultsEvent,
  GameFinishedEvent,
} from '../types/api';

export interface RoomChannelCallbacks {
  onPlayerJoined?: (e: PlayerJoinedRoomEvent) => void;
  onPlayerLeft?: (e: PlayerLeftRoomEvent) => void;
  onRoundStarted?: (e: RoundStartedEvent) => void;
  onRoundResults?: (e: RoundResultsEvent) => void;
  onGameFinished?: (e: GameFinishedEvent) => void;
}

/**
 * Subscribe to the public `game-room.{code}` WebSocket channel.
 * Automatically leaves the channel on unmount or when `roomCode` changes.
 */
export function useRoomChannel(
  roomCode: string | undefined,
  callbacks: RoomChannelCallbacks,
) {
  // Keep callbacks in a ref so the effect doesn't re-subscribe on every render
  const cbRef = useRef(callbacks);
  useEffect(() => {
    cbRef.current = callbacks;
  });

  useEffect(() => {
    if (!roomCode) return;

    const channelName = `game-room.${roomCode}`;
    const channel = echo.channel(channelName);

    channel
      .listen('PlayerJoinedRoom', (e: PlayerJoinedRoomEvent) => {
        cbRef.current.onPlayerJoined?.(e);
      })
      .listen('PlayerLeftRoom', (e: PlayerLeftRoomEvent) => {
        cbRef.current.onPlayerLeft?.(e);
      })
      .listen('MultiplayerRoundStarted', (e: RoundStartedEvent) => {
        cbRef.current.onRoundStarted?.(e);
      })
      .listen('MultiplayerRoundResults', (e: RoundResultsEvent) => {
        cbRef.current.onRoundResults?.(e);
      })
      .listen('MultiplayerGameFinished', (e: GameFinishedEvent) => {
        cbRef.current.onGameFinished?.(e);
      });

    return () => {
      echo.leaveChannel(channelName);
    };
  }, [roomCode]);
}

