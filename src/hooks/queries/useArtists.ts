import { useMutation } from '@tanstack/react-query';
import { searchArtists, importArtist } from '../../api/artists';

export function useArtistSearch() {
  return useMutation({
    mutationFn: (query: string) => searchArtists(query),
  });
}

export function useImportArtist() {
  return useMutation({
    mutationFn: (deezerArtistId: number) => importArtist(deezerArtistId),
  });
}
