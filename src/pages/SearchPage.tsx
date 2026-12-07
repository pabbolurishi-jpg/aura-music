import { AlertTriangle, Clock, ExternalLink, Search as SearchIcon, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrackRowSkeleton } from '../components/Skeletons';
import { SourceBadge } from '../components/SourceBadge';
import { TrackRow } from '../components/TrackRow';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { BlurText } from '../components/reactbits/BlurText';
import { MOOD_LIST, WORK_LIST } from '../data/collections';
import { useDebounce } from '../hooks/useDebounce';
import { usePlayerStore } from '../store/usePlayerStore';
import type { ApiStatus, DiscoveryEntity, SourceFilter, Track } from '../types/music';
import { searchMusicCatalog } from '../utils/searchEngine';

const SOURCE_FILTERS: { id: SourceFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'spotify', label: 'Spotify' },
  { id: 'youtube', label: 'YouTube' },
];

export function SearchPage() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const sourceFilter = usePlayerStore((s) => s.sourceFilter);
  const setSourceFilter = usePlayerStore((s) => s.setSourceFilter);
  const recentSearches = usePlayerStore((s) => s.recentSearches);
  const addRecentSearch = usePlayerStore((s) => s.addRecentSearch);
  const clearRecentSearches = usePlayerStore((s) => s.clearRecentSearches);

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 280);
  const [results, setResults] = useState<Track[]>([]);
  const [entities, setEntities] = useState<DiscoveryEntity[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [statusError, setStatusError] = useState<string | undefined>();
  const [apiStatus, setApiStatus] = useState<ApiStatus>({
    spotifyConfigured: false,
    youtubeConfigured: false,
    mode: 'demo',
  });

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setOffset(0);

    searchMusicCatalog(debouncedQuery, sourceFilter, 0).then((res) => {
      if (!cancelled) {
        setResults(res.tracks);
        setEntities(res.entities);
        setHasMore(res.hasMore);
        setApiStatus(res.apiStatus);
        setStatusError(res.error);
        setLoading(false);
        if (debouncedQuery.trim().length >= 2) {
          addRecentSearch(debouncedQuery.trim());
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, sourceFilter, addRecentSearch]);

  const handleLoadMore = async () => {
    const nextOffset = offset + 12;
    const res = await searchMusicCatalog(debouncedQuery, sourceFilter, nextOffset);
    setResults((prev) => {
      const seen = new Set(prev.map((t) => t.id));
      const appended = res.tracks.filter((t) => !seen.has(t.id));
      return [...prev, ...appended];
    });
    setHasMore(res.hasMore);
    setOffset(nextOffset);
  };

  const hasLiveApis = apiStatus.spotifyConfigured || apiStatus.youtubeConfigured;

  return (
    <div className="space-y-8">
      <AnimatedContent distance={16}>
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-purple-300/75">
            Unified Discovery
          </p>
          <BlurText
            text="Search across sounds"
            className="font-display text-3xl font-bold text-white sm:text-4xl"
          />
        </div>
      </AnimatedContent>

      {/* Search Input + Source Filter Pills */}
      <AnimatedContent delay={0.06}>
        <div className="space-y-4">
          <div className="aura-glass flex items-center gap-3 rounded-[22px] px-4 py-3.5 focus-within:border-purple-400/50">
            <SearchIcon className="h-5 w-5 shrink-0 text-purple-300" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tracks, albums, artists, playlists, moods, or work modes..."
              aria-label="Search music"
              className="w-full bg-transparent text-sm text-white placeholder-white/40 focus:outline-none sm:text-base"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="rounded-full p-1 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter by source">
              {SOURCE_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={sourceFilter === f.id}
                  onClick={() => setSourceFilter(f.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                    sourceFilter === f.id
                      ? 'bg-purple-500 text-white shadow-[0_6px_20px_rgba(168,85,247,0.4)]'
                      : 'border border-white/10 bg-white/[0.04] text-white/65 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <span className="text-[11px] text-white/45">
              {hasLiveApis
                ? `Connected: ${[
                    apiStatus.spotifyConfigured ? 'Spotify' : null,
                    apiStatus.youtubeConfigured ? 'YouTube' : null,
                  ]
                    .filter(Boolean)
                    .join(' + ')}`
                : 'Demo mode (add SPOTIFY / YOUTUBE keys in .env for live search)'}
            </span>
          </div>

          {statusError && (
            <div className="flex items-center gap-2 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{statusError}</span>
            </div>
          )}
        </div>
      </AnimatedContent>

      {/* Recent Searches & Suggested Mood/Work Chips when query is empty */}
      {!query.trim() && (
        <AnimatedContent delay={0.1} className="space-y-6">
          {recentSearches.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/55">
                  <Clock className="h-3.5 w-3.5 text-purple-300" />
                  Recent searches
                </h2>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-xs text-white/45 hover:text-white"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setQuery(item)}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs text-white/80 transition hover:border-purple-400/35 hover:bg-purple-500/15"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/55">
              <Sparkles className="h-3.5 w-3.5 text-purple-300" />
              Browse moods &amp; work modes
            </h2>
            <div className="flex flex-wrap gap-2">
              {MOOD_LIST.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => navigate(`/moods/${m.id}`)}
                  className="rounded-full border border-purple-400/20 bg-purple-500/10 px-4 py-1.5 text-xs font-medium text-purple-200 transition hover:bg-purple-500/25"
                >
                  {m.title}
                </button>
              ))}
              {WORK_LIST.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => navigate(`/work/${w.id}`)}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-white/75 transition hover:border-purple-400/30 hover:text-white"
                >
                  {w.title}
                </button>
              ))}
            </div>
          </section>
        </AnimatedContent>
      )}

      {/* Albums, Artists, Playlists & Channels from Spotify / YouTube */}
      {!loading && entities.length > 0 && (
        <section aria-label="Albums, artists, playlists and channels" className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-white/55">
            Albums, Artists, Playlists &amp; Channels
          </h2>
          <div className="no-scrollbar -mx-1 flex gap-3.5 overflow-x-auto px-1 pb-2">
            {entities.map((entity) => (
              <a
                key={entity.id}
                href={entity.externalUrl}
                target="_blank"
                rel="noreferrer"
                className="aura-glass-soft group flex w-[210px] shrink-0 flex-col justify-between rounded-[20px] p-3 transition hover:-translate-y-0.5 hover:border-purple-400/30"
              >
                <div className="relative mb-2.5 aspect-square w-full overflow-hidden rounded-[14px] bg-[#0A0612]">
                  {entity.artworkUrl ? (
                    <img
                      src={entity.artworkUrl}
                      alt={entity.title}
                      loading="lazy"
                      className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
                        entity.kind === 'artist' || entity.kind === 'channel' ? 'rounded-full p-1' : ''
                      }`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-purple-950/40 text-xs text-white/40">
                      {entity.kind}
                    </div>
                  )}
                  <div className="absolute left-2 top-2">
                    <SourceBadge source={entity.source} compact />
                  </div>
                  <span className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white/80 opacity-0 backdrop-blur-md transition group-hover:opacity-100">
                    <ExternalLink className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div>
                  <p className="truncate text-sm font-semibold text-white">{entity.title}</p>
                  <p className="mt-0.5 truncate text-xs text-white/55">
                    {entity.subtitle}
                    {entity.metaLabel ? ` · ${entity.metaLabel}` : ''}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Track Results */}
      <section aria-label="Search results" className="space-y-3">
        {loading ? (
          <TrackRowSkeleton count={6} />
        ) : results.length === 0 ? (
          <div className="aura-glass-soft rounded-[24px] p-10 text-center">
            <p className="font-display text-lg font-semibold text-white">
              {sourceFilter !== 'all' && !hasLiveApis
                ? `Connect ${sourceFilter === 'spotify' ? 'Spotify' : 'YouTube'} API keys in .env`
                : 'No matching tracks found'}
            </p>
            <p className="mt-1.5 text-sm text-white/55">
              {sourceFilter !== 'all' && !hasLiveApis
                ? 'Switch the source filter back to All to browse the offline catalog, or add API credentials in .env.'
                : 'Try searching by track title, artist, mood, or work mode.'}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              {results.map((track, idx) => (
                <TrackRow key={track.id} track={track} index={idx} queueContext={results} />
              ))}
            </div>
            {hasMore && (
              <div className="pt-4 text-center">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  className="rounded-full border border-white/15 bg-white/[0.05] px-6 py-2.5 text-xs font-semibold text-white/85 transition hover:bg-white/10"
                >
                  Load more results
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
