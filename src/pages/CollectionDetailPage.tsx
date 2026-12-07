import { ArrowLeft, ExternalLink, Play, Shuffle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TrackRowSkeleton } from '../components/Skeletons';
import { SourceBadge } from '../components/SourceBadge';
import { TrackRow } from '../components/TrackRow';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { AnimatedList } from '../components/reactbits/AnimatedList';
import { BlurText } from '../components/reactbits/BlurText';
import { MOOD_COLLECTIONS, WORK_COLLECTIONS } from '../data/collections';
import { usePlayerStore } from '../store/usePlayerStore';
import type { ApiStatus, DiscoveryEntity, MoodTag, Track, WorkTag } from '../types/music';
import { fetchCollectionTracks } from '../utils/searchEngine';

interface CollectionDetailPageProps {
  kind: 'mood' | 'work';
}

export function CollectionDetailPage({ kind }: CollectionDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const playTrack = usePlayerStore((s) => s.playTrack);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const shuffle = usePlayerStore((s) => s.shuffle);

  const [tracks, setTracks] = useState<Track[]>([]);
  const [entities, setEntities] = useState<DiscoveryEntity[]>([]);
  const [isDynamicApi, setIsDynamicApi] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiStatus, setApiStatus] = useState<ApiStatus>({
    spotifyConfigured: false,
    youtubeConfigured: false,
    mode: 'demo',
  });

  const meta =
    kind === 'mood'
      ? MOOD_COLLECTIONS[(id ?? 'calm') as MoodTag]
      : WORK_COLLECTIONS[(id ?? 'coding') as WorkTag];

  useEffect(() => {
    if (!meta) return;
    let cancelled = false;
    setLoading(true);
    fetchCollectionTracks(kind, meta.id).then((res) => {
      if (!cancelled) {
        setTracks(res.tracks);
        setEntities(res.entities);
        setIsDynamicApi(res.isDynamicApi);
        setApiStatus(res.apiStatus);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [kind, meta]);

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
                  {tracks.length} tracks ·{' '}
                  {isDynamicApi && apiStatus.mode !== 'demo'
                    ? 'Dynamic Spotify & YouTube mix'
                    : 'Offline demo collection'}
                </span>
              </div>
            </div>
          </div>
        </header>
      </AnimatedContent>

      {/* Related Playlists & Albums when APIs return them */}
      {!loading && entities.length > 0 && (
        <section aria-label="Curated playlists and albums" className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-white/55">
            Dynamic Playlists &amp; Releases
          </h2>
          <div className="no-scrollbar -mx-1 flex gap-3.5 overflow-x-auto px-1 pb-2">
            {entities.slice(0, 8).map((entity) => (
              <a
                key={entity.id}
                href={entity.externalUrl}
                target="_blank"
                rel="noreferrer"
                className="aura-glass-soft group flex w-[185px] shrink-0 flex-col rounded-[18px] p-3 transition hover:-translate-y-0.5 hover:border-purple-400/30"
              >
                <div className="relative mb-2 aspect-square w-full overflow-hidden rounded-[12px] bg-[#0A0612]">
                  {entity.artworkUrl && (
                    <img
                      src={entity.artworkUrl}
                      alt={entity.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute left-2 top-2">
                    <SourceBadge source={entity.source} compact />
                  </div>
                  <span className="absolute bottom-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition group-hover:opacity-100">
                    <ExternalLink className="h-3 w-3" />
                  </span>
                </div>
                <p className="truncate text-xs font-semibold text-white">{entity.title}</p>
                <p className="mt-0.5 truncate text-[11px] text-white/50">{entity.subtitle}</p>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Tracklist with React Bits AnimatedList */}
      <section aria-label={`${meta.title} tracklist`}>
        {loading ? (
          <TrackRowSkeleton count={6} />
        ) : tracks.length === 0 ? (
          <div className="aura-glass-soft rounded-[22px] p-10 text-center text-sm text-white/60">
            No tracks found in this collection right now.
          </div>
        ) : (
          <AnimatedList
            items={tracks}
            keyExtractor={(t) => t.id}
            renderItem={(track, idx) => (
              <TrackRow track={track} index={idx} queueContext={tracks} />
            )}
          />
        )}
      </section>
    </div>
  );
}
