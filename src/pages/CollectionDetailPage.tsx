import { AlertTriangle, ArrowLeft, Play, Shuffle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { JamendoSetupBanner } from '../components/JamendoSetupBanner';
import { TrackRowSkeleton } from '../components/Skeletons';
import { SourceBadge } from '../components/SourceBadge';
import { TrackRow } from '../components/TrackRow';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { AnimatedList } from '../components/reactbits/AnimatedList';
import { BlurText } from '../components/reactbits/BlurText';
import { MOOD_COLLECTIONS, WORK_COLLECTIONS } from '../data/collections';
import { usePlayerStore } from '../store/usePlayerStore';
import type { MoodTag, Track, WorkTag } from '../types/music';
import { fetchJamendoCollection } from '../utils/jamendoApi';

interface CollectionDetailPageProps {
  kind: 'mood' | 'work';
}

export function CollectionDetailPage({ kind }: CollectionDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const shuffle = usePlayerStore((s) => s.shuffle);

  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [missingClientId, setMissingClientId] = useState(false);
  const [error, setError] = useState<string | undefined>();

  const meta =
    kind === 'mood'
      ? MOOD_COLLECTIONS[(id ?? 'calm') as MoodTag]
      : WORK_COLLECTIONS[(id ?? 'coding') as WorkTag];

  useEffect(() => {
    if (!meta) return;
    let cancelled = false;
    setLoading(true);
    setOffset(0);
    setError(undefined);

    fetchJamendoCollection(kind, meta.id, 0, 20).then((res) => {
      if (!cancelled) {
        setTracks(res.tracks);
        setHasMore(res.hasMore);
        setMissingClientId(Boolean(res.missingClientId));
        setError(res.error);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [kind, meta]);

  const handleLoadMore = async () => {
    if (!meta || loadingMore) return;
    setLoadingMore(true);
    const nextOffset = offset + 20;
    const res = await fetchJamendoCollection(kind, meta.id, nextOffset, 20);
    setTracks((prev) => {
      const seen = new Set(prev.map((t) => t.id));
      return [...prev, ...res.tracks.filter((t) => !seen.has(t.id))];
    });
    setHasMore(res.hasMore);
    setOffset(nextOffset);
    setLoadingMore(false);
  };

  if (!meta) {
    return (
      <div className="aura-glass rounded-[24px] p-10 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Collection not found</h1>
        <Link
          to={kind === 'mood' ? '/moods' : '/work'}
          className="mt-4 inline-block rounded-full bg-purple-500 px-5 py-2 text-sm font-semibold text-white"
        >
          Browse {kind === 'mood' ? 'Moods' : 'Work Modes'}
        </Link>
      </div>
    );
  }

  const handlePlayAll = () => {
    if (tracks.length === 0) return;
    playTrack(tracks[0], tracks);
  };

  const handleShufflePlay = () => {
    if (tracks.length === 0) return;
    if (!shuffle) toggleShuffle();
    const randomTrack = tracks[Math.floor(Math.random() * tracks.length)];
    playTrack(randomTrack, tracks);
  };

  return (
    <div className="space-y-8">
      <Link
        to={kind === 'mood' ? '/moods' : '/work'}
        className="inline-flex items-center gap-2 text-xs font-medium text-white/60 transition hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All {kind === 'mood' ? 'Moods' : 'Work Modes'}
      </Link>

      {/* Blurred Header Banner */}
      <AnimatedContent distance={18}>
        <header className="aura-glass relative overflow-hidden rounded-[28px] p-6 sm:p-8">
          <img
            src={meta.artworkUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050208]/85 via-[#120A1C]/65 to-transparent"
          />

          <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end">
            <img
              src={meta.artworkUrl}
              alt={meta.title}
              className="h-36 w-36 shrink-0 rounded-[22px] border border-white/15 object-cover shadow-2xl sm:h-44 sm:w-44"
            />
            <div className="flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-purple-400/25 bg-purple-500/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-purple-200">
                  {meta.kind === 'mood' ? 'Mood Collection' : 'Work Mode'}
                </span>
                <SourceBadge />
                <span className="text-xs text-white/60">{meta.tempoLabel}</span>
              </div>

              <BlurText
                text={meta.title}
                className="font-display text-3xl font-bold text-white sm:text-5xl"
              />

              <p className="max-w-2xl text-sm leading-relaxed text-white/75">
                {meta.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handlePlayAll}
                  disabled={tracks.length === 0}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(168,85,247,0.45)] transition hover:scale-[1.02] disabled:opacity-50"
                >
                  <Play className="h-4 w-4 fill-white" />
                  Play collection
                </button>

                <button
                  type="button"
                  onClick={handleShufflePlay}
                  disabled={tracks.length === 0}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-medium text-white/85 transition hover:bg-white/10 disabled:opacity-50"
                >
                  <Shuffle className="h-4 w-4" />
                  Shuffle
                </button>

                <span className="text-xs text-white/50">
                  {tracks.length} tracks · Powered by Jamendo
                </span>
              </div>
            </div>
          </div>
        </header>
      </AnimatedContent>

      {missingClientId && <JamendoSetupBanner />}

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tracklist with React Bits AnimatedList */}
      <section aria-label={`${meta.title} tracklist`}>
        {loading ? (
          <TrackRowSkeleton count={6} />
        ) : tracks.length === 0 ? (
          !missingClientId && (
            <div className="aura-glass-soft rounded-[22px] p-10 text-center text-sm text-white/60">
              No tracks returned for this collection right now.
            </div>
          )
        ) : (
          <>
            <AnimatedList
              items={tracks}
              keyExtractor={(t) => t.id}
              renderItem={(track, idx) => (
                <TrackRow track={track} index={idx} queueContext={tracks} />
              )}
            />
            {hasMore && (
              <div className="pt-5 text-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                  className="rounded-full border border-white/15 bg-white/[0.05] px-6 py-2.5 text-xs font-semibold text-white/85 transition hover:bg-white/10 disabled:opacity-50"
                >
                  {loadingMore ? 'Loading more…' : 'Load more tracks'}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
