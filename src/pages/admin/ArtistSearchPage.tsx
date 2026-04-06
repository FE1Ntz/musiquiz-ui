import { useState, useEffect, useRef } from 'react';
import { useImportArtist } from '../../hooks/queries/useArtists';
import { searchArtists } from '../../api/artists';
import { LoadingBlock, EmptyBlock } from '../../components/ui/Feedback';
import toast from 'react-hot-toast';
import type { DeezerArtistResult } from '../../types/api';

export default function ArtistSearchPage() {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState<DeezerArtistResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const importMutation = useImportArtist();
  const abortRef = useRef<AbortController | null>(null);

  // Debounce the query input (400ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  // Fetch results when debounced query changes
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults([]);
      setHasSearched(false);
      return;
    }

    // Cancel previous in-flight request
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let cancelled = false;
    setIsSearching(true);

    searchArtists(debouncedQuery)
      .then((data) => {
        if (cancelled) return;
        setResults(Array.isArray(data) ? data : []);
        setHasSearched(true);
      })
      .catch((err) => {
        if (cancelled) return;
        toast.error(err.response?.data?.message || err.message || 'Search failed');
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [debouncedQuery]);

  const handleImport = async (artist: DeezerArtistResult) => {
    try {
      await importMutation.mutateAsync(artist.id);
      toast.success(`Artist "${artist.name}" imported successfully!`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Import failed');
    }
  };

  return (
    <>
      <h1 className="mb-6 text-2xl font-bold text-white">Artist Search</h1>

      {/* ── search input ──────────────────────────── */}
      <div className="mb-8 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
        <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Search for an artist on Deezer
        </label>
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Radiohead, Daft Punk…"
            className="w-full rounded-xl border border-white/[0.06] bg-white/[0.04] px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-600 focus:border-violet-500/40"
            autoFocus
          />
          {isSearching && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
            </div>
          )}
        </div>
      </div>

      {/* ── loading ──────────────────────────────── */}
      {isSearching && results.length === 0 && <LoadingBlock text="Searching artists…" />}

      {/* ── empty state ──────────────────────────── */}
      {!isSearching && hasSearched && results.length === 0 && (
        <EmptyBlock text="No artists found. Try a different search term." />
      )}

      {/* ── results grid ─────────────────────────── */}
      {results.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((artist) => (
            <div
              key={artist.id}
              className="group overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.02] transition hover:border-violet-500/30 hover:bg-white/[0.04]"
            >
              <div className="flex items-center gap-4 p-5">
                {artist.picture_medium || artist.picture ? (
                  <img
                    src={artist.picture_medium || artist.picture}
                    alt={artist.name}
                    className="h-16 w-16 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-violet-600/10 text-2xl">
                    🎤
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-bold text-zinc-100 group-hover:text-white">
                    {artist.name}
                  </h3>
                  <div className="mt-1 flex gap-3 text-[11px] text-zinc-600">
                    {artist.nb_album != null && <span>{artist.nb_album} albums</span>}
                    {artist.nb_fan != null && <span>{artist.nb_fan.toLocaleString()} fans</span>}
                  </div>
                </div>
              </div>
              <div className="border-t border-white/[0.04] px-5 py-3">
                <button
                  onClick={() => handleImport(artist)}
                  disabled={importMutation.isPending}
                  className="w-full rounded-xl bg-violet-600/15 px-4 py-2 text-xs font-semibold text-violet-400 transition hover:bg-violet-600/25 disabled:opacity-40"
                >
                  {importMutation.isPending ? 'Importing…' : 'Import Artist →'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
